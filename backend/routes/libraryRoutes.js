const express = require('express');
const router = express.Router();
const {
    addToLibrary,
    removeFromLibrary,
    getUserLibrary,
    getUserLibraryStats
} = require('../controllers/libraryController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/', addToLibrary);
router.delete('/:id', removeFromLibrary);
router.get('/user/:userId', getUserLibrary);
router.get('/user/:userId/stats', getUserLibraryStats);

module.exports = router;

