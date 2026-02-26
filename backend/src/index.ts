import { createServer } from 'http';
import { app } from './app';
import { env } from './config/env';
import { initSocket } from './ws/socket.gateway';
import { prisma } from './prisma/client';

const startServer = async () => {
    try {
        await prisma.$connect();
        console.log('✅ Connected to database');

        const server = createServer(app);

        initSocket(server);
        console.log('✅ Socket.io initialized');

        server.listen(env.PORT, () => {
            console.log(`🚀 Server running on port ${env.PORT}`);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
};

startServer();
