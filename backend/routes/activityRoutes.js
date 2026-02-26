const express = require('express');
const router = express.Router();
const {
    getFeed,
    getUserActivities
} = require('../controllers/activityController');
const { protect } = require('../middleware/auth');

router.get('/feed', protect, getFeed);
router.get('/user/:userId', getUserActivities);

module.exports = router;

