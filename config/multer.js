const multer = require('multer');
const path = require('path');

// 1. Define where to store the files (the /uploads folder we created)
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        // 2. Give each file a unique name based on the current time
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });
module.exports = upload;
