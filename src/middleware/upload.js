const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
	destination: function (_req, _file, cb) {
		cb(null, path.join(__dirname, '../../public/img'));
	},
	filename: function (_req, file, cb) {
		const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
		const ext = path.extname(file.originalname) || '.png';
		cb(null, uniqueSuffix + ext);
	}
});

const fileFilter = (_req, file, cb) => {
	if (/^image\//.test(file.mimetype)) {
		cb(null, true);
	} else {
		cb(new Error('Only image uploads are allowed'));
	}
};

const upload = multer({ storage, fileFilter });

module.exports = upload;
