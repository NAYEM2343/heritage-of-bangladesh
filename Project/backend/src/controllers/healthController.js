import env from '../config/env.js';

export function getHealthStatus(req, res) {
  res.status(200).json({
    success: true,
    message: 'Heritage of Bangladesh API is healthy and running.',
    data: {
      service: env.appName,
      version: env.apiVersion,
      environment: env.nodeEnv,
      status: 'UP',
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      timestamp: new Date().toISOString(),
    },
  });
}
