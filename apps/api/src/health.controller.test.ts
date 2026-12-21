import { afterEach, describe, expect, it } from 'vitest';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  const original = process.env.PAYMENTS_ENABLED;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.PAYMENTS_ENABLED;
    } else {
      process.env.PAYMENTS_ENABLED = original;
    }
  });

  it('reports ok status with payments disabled by default', () => {
    delete process.env.PAYMENTS_ENABLED;
    const controller = new HealthController();
    const res = controller.check();
    expect(res.status).toBe('ok');
    expect(res.service).toBe('remotehaya-api');
    expect(res.paymentsEnabled).toBe(false);
    expect(typeof res.timestamp).toBe('string');
  });
});
