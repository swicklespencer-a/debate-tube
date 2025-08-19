// Firebase Cloud Function for automated cleanup of expired debate rounds
const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();

const db = admin.firestore();

const logger = functions.logger;

exports.purgeExpiredRounds = functions.pubsub
  .schedule('every 24 hours')
  .timeZone('America/New_York')
  .onRun(async (context) => {
    try {
      logger.info('Starting expired rounds cleanup process');
      
      const now = admin.firestore.Timestamp.now();
      
      const expiredRoundsQuery = db.collection('rounds')
        .where('dateTime', '<', new Date(Date.now() - 24 * 60 * 60 * 1000));
      
      const expiredRoundsSnapshot = await expiredRoundsQuery.get();
      
      if (expiredRoundsSnapshot.empty) {
        logger.info('No expired rounds found for cleanup');
        return null;
      }
      
      const batch = db.batch();
      let deletedCount = 0;
      
      expiredRoundsSnapshot.forEach(doc => {
        const roundData = doc.data();
        const roundDate = roundData.dateTime?.toDate?.() || new Date(roundData.dateTime);
        const hoursSinceEnd = (now.toDate().getTime() - roundDate.getTime()) / (1000 * 60 * 60);
        
        if (hoursSinceEnd > 24) {
          batch.delete(doc.ref);
          deletedCount++;
          logger.info(`Marked round ${doc.id} for deletion (ended ${hoursSinceEnd.toFixed(1)} hours ago)`);
        }
      });
      
      if (deletedCount > 0) {
        await batch.commit();
        logger.info(`Successfully deleted ${deletedCount} expired rounds`);
      } else {
        logger.info('No rounds met the deletion criteria');
      }
      
      return { deletedCount, timestamp: now.toDate().toISOString() };
      
    } catch (error) {
      logger.error('Error during expired rounds cleanup:', error);
      throw error;
    }
  });