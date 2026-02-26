const express = require('express');
const router = express.Router();
const {
    searchContent,
    getContentDetails,
    getPopularContent,
    getTopRatedContent,
    filterContent
} = require('../controllers/contentController');
const { protect } = require('../middleware/auth');

router.get('/search', searchContent);
router.get('/popular', getPopularContent);
router.get('/top-rated', getTopRatedContent);
router.get('/filter', filterContent);
router.get('/:id',protect, getContentDetails);

module.exports = router;

