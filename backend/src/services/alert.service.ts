import Redis from 'ioredis';
import { env } from '../config/env';
import { prisma } from '../prisma/client';
import { getIO } from '../ws/socket.gateway';
import { Assessment } from '@prisma/client';

export const redisPublisher = new Redis(env.REDIS_URL);
export const redisSubscriber = new Redis(env.REDIS_URL);
export const redisCache = new Redis(env.REDIS_URL);

redisSubscriber.on('error', (err) => console.error('Redis Subscriber Error:', err));
redisPublisher.on('error', (err) => console.error('Redis Publisher Error:', err));
redisCache.on('error', (err) => console.error('Redis Cache Error:', err));

export const CHANNELS = {
    ASSESSMENT_CREATED: 'ASSESSMENT_CREATED',
    MAP_INVALIDATED: 'MAP_INVALIDATED'
};

export class AlertService {
    static init() {
        redisSubscriber.subscribe(CHANNELS.ASSESSMENT_CREATED, (err, count) => {
            if (err) {
                console.error('❌ Failed to subscribe to alerts channel:', err);
            } else {
                console.log(`✅ Subscribed to ${count} Redis channels`);
            }
        });

        redisSubscriber.on('message', async (channel, message) => {
            if (channel === CHANNELS.ASSESSMENT_CREATED) {
                await this.handleNewAssessment(JSON.parse(message));
            }
        });
    }

    static async handleNewAssessment(assessment: Assessment) {
        try {
            if (assessment.severityScore > 70) {
                const alert = await prisma.alert.create({
                    data: {
                        assessmentId: assessment.id,
                        zoneId: assessment.zoneId,
                        severityScore: assessment.severityScore,
                        message: `CRITICAL ALERT: High severity damage reported in zone ${assessment.zoneId} (Score: ${assessment.severityScore})`,
                    }
                });

                const io = getIO();
                io.emit('alertFired', {
                    alertId: alert.id,
                    zone: assessment.zoneId, // Integration point: FE Dashboard needs to listen to this
                    severityScore: alert.severityScore,
                    message: alert.message,
                    timestamp: alert.createdAt
                });

                console.log(`🚨 Alert created and emitted for assessment ${assessment.id}`);
            }
        } catch (e) {
            console.error('❌ Error processing alert from assessment:', e);
        }
    }
}
