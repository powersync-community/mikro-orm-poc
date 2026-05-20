import { createPublicKey, generateKeyPairSync } from 'node:crypto';

const keyPair = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: {
    type: 'spki',
    format: 'pem',
  },
  privateKeyEncoding: {
    type: 'pkcs8',
    format: 'pem',
  },
});

export const JWT_KEY_ID = 'local-dev';

export const jwtSecret = {
  private: keyPair.privateKey,
  public: keyPair.publicKey,
};

export const jwks = {
  keys: [
    {
      ...createPublicKey(keyPair.publicKey).export({ format: 'jwk' }),
      kid: JWT_KEY_ID,
      use: 'sig',
      alg: 'RS256',
    },
  ],
};
