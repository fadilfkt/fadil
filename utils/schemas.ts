import Ajv, { ErrorObject, Schema } from 'ajv';
import addFormats from 'ajv-formats';
import { expect } from '@playwright/test';

/**
 * JSON Schemas describing the API contracts under test.
 * Contract tests fail loudly if a field is renamed, removed or changes type.
 */
const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

export function expectValidSchema(data: unknown, schema: Schema, label = 'response'): void {
  const validate = ajv.compile(schema);
  const valid = validate(data);
  const details = (validate.errors ?? [])
    .map((e: ErrorObject) => `${e.instancePath || '/'} ${e.message}`)
    .join('; ');
  expect(valid, `${label} should match its JSON schema. Violations: ${details}`).toBe(true);
}

export const postSchema: Schema = {
  type: 'object',
  required: ['userId', 'id', 'title', 'body'],
  properties: {
    userId: { type: 'integer' },
    id: { type: 'integer' },
    title: { type: 'string', minLength: 1 },
    body: { type: 'string' },
  },
  additionalProperties: false,
};

export const commentSchema: Schema = {
  type: 'object',
  required: ['postId', 'id', 'name', 'email', 'body'],
  properties: {
    postId: { type: 'integer' },
    id: { type: 'integer' },
    name: { type: 'string' },
    email: { type: 'string', format: 'email' },
    body: { type: 'string' },
  },
  additionalProperties: false,
};

export const userSchema: Schema = {
  type: 'object',
  required: ['id', 'name', 'username', 'email', 'address', 'phone', 'website', 'company'],
  properties: {
    id: { type: 'integer' },
    name: { type: 'string' },
    username: { type: 'string' },
    email: { type: 'string', format: 'email' },
    address: {
      type: 'object',
      required: ['street', 'suite', 'city', 'zipcode', 'geo'],
      properties: {
        street: { type: 'string' },
        suite: { type: 'string' },
        city: { type: 'string' },
        zipcode: { type: 'string' },
        geo: {
          type: 'object',
          required: ['lat', 'lng'],
          properties: { lat: { type: 'string' }, lng: { type: 'string' } },
        },
      },
    },
    phone: { type: 'string' },
    website: { type: 'string' },
    company: {
      type: 'object',
      required: ['name', 'catchPhrase', 'bs'],
      properties: { name: { type: 'string' }, catchPhrase: { type: 'string' }, bs: { type: 'string' } },
    },
  },
};

export const tokenSchema: Schema = {
  type: 'object',
  required: ['access_token', 'token_type', 'expires_in'],
  properties: {
    access_token: { type: 'string', minLength: 20 },
    token_type: { type: 'string' },
    expires_in: { type: 'integer', minimum: 1 },
  },
};

export const currentUserSchema: Schema = {
  type: 'object',
  required: ['id', 'email'],
  properties: { id: { type: ['string', 'integer'] }, email: { type: 'string', format: 'email' } },
};

export const productSchema: Schema = {
  type: 'object',
  required: ['id', 'name', 'price'],
  properties: {
    id: { type: ['string', 'integer'] },
    name: { type: 'string', minLength: 1 },
    price: { type: 'number', minimum: 0 },
  },
};

export const productPageSchema: Schema = {
  type: 'object',
  required: ['current_page', 'data', 'total'],
  properties: {
    current_page: { type: 'integer', minimum: 1 },
    data: { type: 'array', minItems: 1, items: productSchema },
    total: { type: 'integer', minimum: 1 },
  },
};
