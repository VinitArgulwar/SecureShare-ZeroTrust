const crypto = require("crypto");

const ALGORITHM = "aes-256-cbc";
const ENCRYPTION_KEY = Buffer.from(
    process.env.FILE_ENCRYPTION_KEY || "",
    "hex"
);

/**
 * Encrypts a buffer using AES-256-CBC.
 * @param {Buffer} buffer - The buffer to encrypt.
 * @returns {Object} - Object containing encryptedBuffer and iv (hex).
 */
const encryptBuffer = (buffer) => {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
    return {
        encryptedBuffer: encrypted,
        iv: iv.toString("hex")
    };
};

/**
 * Decrypts an encrypted buffer using AES-256-CBC.
 * @param {Buffer} buffer - The encrypted buffer.
 * @param {string} ivHex - The initialization vector in hex format.
 * @returns {Buffer} - Decrypted buffer.
 */
const decryptBuffer = (buffer, ivHex) => {
    const iv = Buffer.from(ivHex, "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    const decrypted = Buffer.concat([decipher.update(buffer), decipher.final()]);
    return decrypted;
};

module.exports = {
    encryptBuffer,
    decryptBuffer
};
