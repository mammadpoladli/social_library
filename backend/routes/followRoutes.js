const express = require('express');
const router = express.Router();
const {
    followUser,
    unfollowUser,
    getFollowers,
    getFollowing,
    getFollowStatus
} = require('../controllers/followController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/:userId', followUser);
router.delete('/:userId', unfollowUser);
router.get('/status/:userId', getFollowStatus);
router.get('/followers/:userId', getFollowers);
router.get('/following/:userId', getFollowing);

module.exports = router;

