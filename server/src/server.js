const { validateEnv } = require('./config/env');
validateEnv();

const app = require('./app');
const pool = require('./config/db');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

let shuttingDown = false;

function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}. Closing server and database pool...`);

    const forceTimer = setTimeout(() => {
        console.error('Graceful shutdown timed out; forcing exit.');
        process.exit(1);
    }, 10000);
    forceTimer.unref();

    server.close(async () => {
        try {
            await pool.end();
            clearTimeout(forceTimer);
            process.exit(0);
        } catch (error) {
            console.error('Error closing MySQL pool:', error.message);
            clearTimeout(forceTimer);
            process.exit(1);
        }
    });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));