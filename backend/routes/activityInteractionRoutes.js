const express = require('express');
const router = express.Router();
const {
    toggleLike,
    addComment,
    getActivityComments,
    updateComment,
    deleteComment,
    getActivityLikes
} = require('../controllers/activityInteractionController');
const { protect } = require('../middleware/auth');

router.post('/likes', protect, toggleLike);
router.get('/likes/:activityType/:activityId',protect,getActivityLikes);
router.post('/comments', protect, addComment);
router.get('/comments/:activityType/:activityId', getActivityComments);
router.put('/comments/:id', protect, updateComment);
router.delete('/comments/:id', protect, deleteComment);

module.exports = router;

