import asyncio
import json
from aiokafka import AIOKafkaConsumer
from services.config import config
from loguru import logger

async def consume():
    consumer = AIOKafkaConsumer(
        "orders",
        bootstrap_servers=config.KAFKA_BOOTSTRAP_SERVERS,
        group_id="notification_group"
    )
    await consumer.start()
    logger.info("Notification Service Started. Waiting for orders...")
    
    try:
        async for msg in consumer:
            order = json.loads(msg.value.decode('utf-8'))
            logger.info(f"RECEIVED ORDER: Total ${order['total']} for User {order['user_id']}")
            logger.info(f"Sending Email to user...")
            # Here you would integrate SMTP or Firebase
    finally:
        await consumer.stop()

if __name__ == "__main__":
    asyncio.run(consume())