import SEAL from 'node-seal';
import config from '../config';
import logger from '../utils/logger';
import { EncryptedData, SealParameters, IoTDataPoint } from '../types';

/**
 * SEAL Encryption Service
 * Implements homomorphic encryption using Microsoft SEAL library
 * This allows computation on encrypted data without decryption
 */
class SealService {
  private seal: any;
  private initialized: boolean = false;
  private contexts: Map<string, any> = new Map();

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      logger.info('Initializing SEAL encryption library...');
      this.seal = await SEAL();
      this.initialized = true;
      logger.info('SEAL encryption library initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize SEAL', { error });
      throw new Error(`SEAL initialization failed: ${error}`);
    }
  }

  /**
   * Create a new SEAL context with specified parameters
   * @returns Context ID and public key
   */
  async createContext(
    contextId: string
  ): Promise<{ contextId: string; publicKey: string; parameters: SealParameters }> {
    await this.initialize();

    try {
      // Create encryption parameters
      const schemeType = this.seal.SchemeType.bfv;
      const securityLevel = this.seal.SecurityLevel.tc128;
      const polyModulusDegree = config.seal.polyModulusDegree;
      const bitSizes = [36, 36, 37];

      const parms = this.seal.EncryptionParameters(schemeType);
      parms.setPolyModulusDegree(polyModulusDegree);
      parms.setCoeffModulus(
        this.seal.CoeffModulus.Create(polyModulusDegree, Int32Array.from(bitSizes))
      );
      parms.setPlainModulus(
        this.seal.PlainModulus.Batching(polyModulusDegree, 20) // 20-bit plain modulus
      );

      // Create context
      const context = this.seal.Context(parms, true, securityLevel);

      if (!context.parametersSet()) {
        throw new Error('SEAL parameters not valid');
      }

      // Generate keys
      const keyGenerator = this.seal.KeyGenerator(context);
      const publicKey = keyGenerator.createPublicKey();
      const secretKey = keyGenerator.secretKey();

      // Create encryptor, decryptor, evaluator, encoder
      const encryptor = this.seal.Encryptor(context, publicKey);
      const decryptor = this.seal.Decryptor(context, secretKey);
      const evaluator = this.seal.Evaluator(context);
      const encoder = this.seal.BatchEncoder(context);

      // Store context
      this.contexts.set(contextId, {
        context,
        parms,
        publicKey,
        secretKey,
        encryptor,
        decryptor,
        evaluator,
        encoder,
      });

      // Serialize public key
      const publicKeyBase64 = publicKey.save();

      const parameters: SealParameters = {
        polyModulusDegree,
        plainModulus: config.seal.plainModulus,
        securityLevel: 128,
      };

      logger.info('SEAL context created', { contextId, polyModulusDegree });

      return {
        contextId,
        publicKey: publicKeyBase64,
        parameters,
      };
    } catch (error) {
      logger.error('Failed to create SEAL context', { error, contextId });
      throw new Error(`SEAL context creation failed: ${error}`);
    }
  }

  /**
   * Encrypt IoT data points using SEAL
   * @param contextId - Context ID to use for encryption
   * @param data - Array of IoT data points
   * @returns Encrypted data
   */
  async encryptData(contextId: string, data: IoTDataPoint[]): Promise<EncryptedData> {
    await this.initialize();

    const ctx = this.contexts.get(contextId);
    if (!ctx) {
      throw new Error(`Context ${contextId} not found`);
    }

    try {
      // Convert IoT data to array of numbers (values only)
      const values = data.map(d => Math.round(d.value * 1000)); // Scale to integers

      // Pad array to match polynomial degree
      const slotCount = ctx.encoder.slotCount();
      while (values.length < slotCount) {
        values.push(0);
      }

      // Encode values
      const plaintext = ctx.encoder.encode(Int32Array.from(values.slice(0, slotCount)));

      // Encrypt
      const ciphertext = ctx.encryptor.encrypt(plaintext);

      // Serialize ciphertext
      const ciphertextBase64 = ciphertext.save();

      const encrypted: EncryptedData = {
        ciphertext: ciphertextBase64,
        publicKey: ctx.publicKey.save(),
        parameters: {
          polyModulusDegree: config.seal.polyModulusDegree,
          plainModulus: config.seal.plainModulus,
          securityLevel: 128,
        },
      };

      logger.debug('Data encrypted with SEAL', {
        contextId,
        dataPoints: data.length,
        ciphertextSize: ciphertextBase64.length,
      });

      return encrypted;
    } catch (error) {
      logger.error('Failed to encrypt data with SEAL', { error, contextId });
      throw new Error(`SEAL encryption failed: ${error}`);
    }
  }

  /**
   * Decrypt SEAL encrypted data
   * @param contextId - Context ID used for encryption
   * @param encryptedData - Encrypted data to decrypt
   * @param originalDataLength - Original number of data points
   * @returns Decrypted values
   */
  async decryptData(
    contextId: string,
    encryptedData: EncryptedData,
    originalDataLength: number
  ): Promise<number[]> {
    await this.initialize();

    const ctx = this.contexts.get(contextId);
    if (!ctx) {
      throw new Error(`Context ${contextId} not found`);
    }

    try {
      // Load ciphertext
      const ciphertext = ctx.encryptor.context.cipherText();
      ciphertext.load(ctx.context, encryptedData.ciphertext);

      // Decrypt
      const plaintext = ctx.decryptor.decrypt(ciphertext);

      // Decode
      const decoded = ctx.encoder.decode(plaintext, true);

      // Extract original values and scale back
      const values = Array.from(decoded.slice(0, originalDataLength)).map(
        (v: number) => v / 1000
      );

      logger.debug('Data decrypted with SEAL', {
        contextId,
        dataPoints: values.length,
      });

      return values;
    } catch (error) {
      logger.error('Failed to decrypt data with SEAL', { error, contextId });
      throw new Error(`SEAL decryption failed: ${error}`);
    }
  }

  /**
   * Perform homomorphic addition on encrypted data
   * This allows adding two encrypted datasets without decrypting them
   * @param contextId - Context ID
   * @param ciphertext1 - First encrypted dataset
   * @param ciphertext2 - Second encrypted dataset
   * @returns Encrypted sum
   */
  async addEncrypted(
    contextId: string,
    ciphertext1: string,
    ciphertext2: string
  ): Promise<string> {
    await this.initialize();

    const ctx = this.contexts.get(contextId);
    if (!ctx) {
      throw new Error(`Context ${contextId} not found`);
    }

    try {
      // Load ciphertexts
      const cipher1 = ctx.encryptor.context.cipherText();
      cipher1.load(ctx.context, ciphertext1);

      const cipher2 = ctx.encryptor.context.cipherText();
      cipher2.load(ctx.context, ciphertext2);

      // Perform homomorphic addition
      const result = ctx.evaluator.add(cipher1, cipher2);

      return result.save();
    } catch (error) {
      logger.error('Failed to perform homomorphic addition', { error, contextId });
      throw new Error(`SEAL homomorphic addition failed: ${error}`);
    }
  }

  /**
   * Perform homomorphic multiplication on encrypted data
   * @param contextId - Context ID
   * @param ciphertext1 - First encrypted dataset
   * @param ciphertext2 - Second encrypted dataset
   * @returns Encrypted product
   */
  async multiplyEncrypted(
    contextId: string,
    ciphertext1: string,
    ciphertext2: string
  ): Promise<string> {
    await this.initialize();

    const ctx = this.contexts.get(contextId);
    if (!ctx) {
      throw new Error(`Context ${contextId} not found`);
    }

    try {
      // Load ciphertexts
      const cipher1 = ctx.encryptor.context.cipherText();
      cipher1.load(ctx.context, ciphertext1);

      const cipher2 = ctx.encryptor.context.cipherText();
      cipher2.load(ctx.context, ciphertext2);

      // Perform homomorphic multiplication
      const result = ctx.evaluator.multiply(cipher1, cipher2);

      // Relinearize to reduce ciphertext size
      const relinKeys = ctx.keyGenerator.createRelinKeys();
      const relinearized = ctx.evaluator.relinearize(result, relinKeys);

      return relinearized.save();
    } catch (error) {
      logger.error('Failed to perform homomorphic multiplication', { error, contextId });
      throw new Error(`SEAL homomorphic multiplication failed: ${error}`);
    }
  }

  /**
   * Delete a context to free memory
   * @param contextId - Context ID to delete
   */
  deleteContext(contextId: string): void {
    if (this.contexts.has(contextId)) {
      this.contexts.delete(contextId);
      logger.info('SEAL context deleted', { contextId });
    }
  }

  /**
   * Get context information
   * @param contextId - Context ID
   * @returns Context parameters
   */
  getContextInfo(contextId: string): SealParameters | null {
    const ctx = this.contexts.get(contextId);
    if (!ctx) return null;

    return {
      polyModulusDegree: config.seal.polyModulusDegree,
      plainModulus: config.seal.plainModulus,
      securityLevel: 128,
    };
  }
}

// Export singleton instance
export default new SealService();
