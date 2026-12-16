import { describe, expect, it } from 'vitest';

import { ConfigError, loadConfig } from './env.js';

const valid = {
  CLIENT_ORIGIN: 'http://localhost:5173',
  MONGODB_URI: 'mongodb://127.0.0.1:1/parkup?replicaSet=rs0',
};

function problemsFor(changes) {
  try {
    loadConfig({ ...valid, ...changes });
  } catch (error) {
    expect(error).toBeInstanceOf(ConfigError);
    return error.problems;
  }
  return [];
}

describe('loadConfig', () => {
  it('applies defaults and reads the database settings', () => {
    expect(loadConfig(valid)).toEqual({
      environment: 'development',
      host: '127.0.0.1',
      port: 4000,
      logLevel: 'info',
      clientOrigin: 'http://localhost:5173',
      mongodb: { uri: valid.MONGODB_URI, databaseName: 'parkup', replicaSet: 'rs0' },
    });
  });

  it('accepts a connection string with several hosts and credentials', () => {
    const uri = 'mongodb://user:p%40ss@a:1,b:2,c:3/parkup?authSource=admin&replicaSet=rs0';
    expect(loadConfig({ ...valid, MONGODB_URI: uri }).mongodb.replicaSet).toBe('rs0');
  });

  it.each(['0.0.0.0', '::1'])('accepts HOST=%s', (HOST) => {
    expect(loadConfig({ ...valid, HOST }).host).toBe(HOST);
  });

  it('names every missing setting at once', () => {
    expect(problemsFor({ CLIENT_ORIGIN: undefined, MONGODB_URI: undefined })).toEqual([
      'CLIENT_ORIGIN is required',
      'MONGODB_URI is required',
    ]);
  });

  it.each([
    ['HOST', ''],
    ['HOST', 'localhost'],
    ['HOST', '127.0.0.1:4000'],
    ['PORT', '0'],
    ['PORT', '65536'],
    ['PORT', '40.5'],
    ['PORT', ''],
    ['NODE_ENV', 'staging'],
    ['LOG_LEVEL', 'loud'],
    ['CLIENT_ORIGIN', '*'],
    ['CLIENT_ORIGIN', 'http://localhost:5173/'],
    ['CLIENT_ORIGIN', 'ftp://localhost'],
    ['MONGODB_URI', 'http://127.0.0.1/parkup?replicaSet=rs0'],
    ['MONGODB_URI', 'mongodb://127.0.0.1:1/?replicaSet=rs0'],
    ['MONGODB_URI', 'mongodb://127.0.0.1:1/parkup'],
    ['MONGODB_URI', 'mongodb://127.0.0.1:1/parkup?replicaSet='],
    ['MONGODB_URI', 'mongodb://127.0.0.1:1/parkup?replicaSet=rs0&directConnection=true'],
  ])('rejects %s=%j and names the setting', (name, value) => {
    const problems = problemsFor({ [name]: value });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(new RegExp(`^${name} must`));
  });

  it('never repeats a rejected value', () => {
    const problems = problemsFor({
      MONGODB_URI: 'mongodb://admin:hunter2@db.internal/parkup',
      LOG_LEVEL: 'hunter2',
      HOST: 'hunter2',
      PORT: 'hunter2',
      CLIENT_ORIGIN: 'hunter2',
    });
    expect(problems).toHaveLength(5);
    expect(problems.join()).not.toMatch(/hunter2|db\.internal/);
  });
});
