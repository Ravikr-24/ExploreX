
const { test, mock } = require("node:test");
const assert = require("node:assert/strict");

const cloudinary = require("../config/cloudinary");
const Destination = require("../models/Destination");

// Mock upload_stream before importing controller
let uploadMode = "success";
let uploadCount = 0;
let destroyCalls = [];

let invalidUploadResult = false;
let cleanupShouldFail = false;

mock.method(
    cloudinary.uploader,
    "upload_stream",
    (options, callback) => {
        const currentUpload = uploadCount++;

        return {
            end(buffer) {
                if (
                    uploadMode === "fail-first" ||
                    (uploadMode === "partial" && currentUpload === 1)
                ) {
                    callback(new Error("Cloudinary upload failed"));
                    return;
                }

                if (invalidUploadResult) {
                    callback(null, {
                        secure_url: `https://test.example/image-${currentUpload}.jpg`,
                    });
                    return;
                }

                callback(null, {
                    secure_url: `https://test.example/image-${currentUpload}.jpg`,
                    public_id: `test/image-${currentUpload}`,
                });
            },
        };
    }
);

mock.method(
    cloudinary.uploader,
    "destroy",
    async (publicId) => {
        destroyCalls.push(publicId);

        if (cleanupShouldFail) {
            throw new Error("Cloudinary cleanup failed");
        }

        return { result: "ok" };
    }
);

// Mock Destination.findById before importing controller
let saveMode = "success";

const fakeAttraction = {
    _id: "6ace04e09c9486a3248c15b3",
    name: "Mahabodhi Temple",
    images: [],
};

const fakeDestination = {
    attractions: [fakeAttraction],

    async save() {
        if (saveMode === "fail") {
            throw new Error("Database save failed");
        }
    },
};

mock.method(
    Destination,
    "findById",
    async () => fakeDestination
);

const {
    addAttractionImages,
} = require("../controllers/destinationController");

function createRequest() {
    return {
        params: {
            id: "6acdc4731fd013214bd9ec32",
            attractionId: "6ace04e09c9486a3248c15b3",
        },
        files: [
            { buffer: Buffer.from("image-1") },
        ],
    };
}

function createResponse() {
    return {
        statusCode: null,
        body: null,

        status(code) {
            this.statusCode = code;
            return this;
        },

        json(data) {
            this.body = data;
            return this;
        },
    };
}

function createNext() {
    const next = (error) => {
        next.error = error;
    };

    next.error = null;

    return next;
}

// Test 5: Cloudinary upload failure

fakeAttraction.images = [];
test("Test 5 - Cloudinary upload failure", async () => {
    uploadMode = "fail-first";
    uploadCount = 0;
    destroyCalls = [];

    const req = createRequest();
    const res = createResponse();
    const next = createNext();
    await addAttractionImages(req, res, createNext());

    assert.deepEqual(destroyCalls, []);
    assert.equal(res.statusCode, null);
});

// Test 6: Partial upload failure

fakeAttraction.images = [];
test("Test 6 - Partial upload cleanup", async () => {
    uploadMode = "partial";
    uploadCount = 0;
    destroyCalls = [];

    const req = createRequest();
    req.files.push({ buffer: Buffer.from("image-2") });

    const res = createResponse();

    const next = createNext();

    await addAttractionImages(req, res, createNext());

    assert.deepEqual(destroyCalls, ["test/image-0"]);
    assert.equal(res.statusCode, null);
});

// Test 7: MongoDB save failure

fakeAttraction.images = [];
test("Test 7 - Database save failure cleanup", async () => {
    uploadMode = "success";
    uploadCount = 0;
    destroyCalls = [];
    saveMode = "fail";

    const req = createRequest();
    const res = createResponse();

    const next = createNext();

    await addAttractionImages(req, res, createNext());

    assert.deepEqual(destroyCalls, ["test/image-0"]);
    assert.equal(res.statusCode, null);

    saveMode = "success";
});

// Test 8: Cleanup operation itself fails
test("Test 8 - Cleanup failure is handled safely", async () => {
    fakeAttraction.images = [];
    uploadMode = "partial";
    uploadCount = 0;
    destroyCalls = [];
    invalidUploadResult = false;
    cleanupShouldFail = true;

    const req = createRequest();
    req.files.push({ buffer: Buffer.from("image-2") });

    const res = createResponse();
    const next = createNext();

    await addAttractionImages(req, res, next);

    assert.equal(next.error.message, "Cloudinary upload failed");
    assert.deepEqual(destroyCalls, ["test/image-0"]);
});

// Test 9: Invalid Cloudinary upload result
test("Test 9 - Invalid Cloudinary result", async () => {
    fakeAttraction.images = [];
    uploadMode = "success";
    uploadCount = 0;
    destroyCalls = [];
    invalidUploadResult = true;
    cleanupShouldFail = false;

    const req = createRequest();
    const res = createResponse();
    const next = createNext();

    await addAttractionImages(req, res, next);

    assert.match(
        next.error.message,
        /invalid upload result/i
    );

    assert.deepEqual(destroyCalls, []);
});

// Test 10: Successful multiple image upload
test("Test 10 - Multiple images upload successfully", async () => {
    fakeAttraction.images = [];
    uploadMode = "success";
    uploadCount = 0;
    destroyCalls = [];
    invalidUploadResult = false;
    cleanupShouldFail = false;
    saveMode = "success";

    const req = createRequest();
    req.files.push({ buffer: Buffer.from("image-2") });

    const res = createResponse();
    const next = createNext();

    await addAttractionImages(req, res, next);

    assert.equal(next.error, null);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.attraction.images.length, 2);
    assert.deepEqual(destroyCalls, []);
});
