
const { test } = require("node:test");
const assert = require("node:assert/strict");

const validateImageContent = require("../middleware/imageContentValidation");

// Valid image test buffers
const validJPG = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0,
    0x00, 0x10, 0x4a, 0x46,
    0x49, 0x46, 0x00, 0x01,
]);

const validPNG = Buffer.from([
    0x89, 0x50, 0x4e, 0x47,
    0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52,
]);

const validWEBP = Buffer.from([
    0x52, 0x49, 0x46, 0x46,
    0x1a, 0x00, 0x00, 0x00,
    0x57, 0x45, 0x42, 0x50,
    0x56, 0x50, 0x38, 0x20,
    0x0e, 0x00, 0x00, 0x00,
]);

// Mock response object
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

// Run middleware and capture its result
async function runValidation(req) {
    const res = createResponse();

    let nextCalled = false;
    let nextError = null;

    const next = (error) => {
        nextCalled = true;
        nextError = error || null;
    };

    await validateImageContent(req, res, next);

    return {
        res,
        nextCalled,
        nextError,
    };
}

// Test 11: Valid JPG, PNG and WEBP images
test("Test 11 - Valid image formats are accepted", async () => {
    const req = {
        files: [
            {
                mimetype: "image/jpeg",
                buffer: validJPG,
            },
            {
                mimetype: "image/png",
                buffer: validPNG,
            },
            {
                mimetype: "image/webp",
                buffer: validWEBP,
            },
        ],
    };

    const { res, nextCalled, nextError } =
        await runValidation(req);

    assert.equal(nextCalled, true);
    assert.equal(nextError, null);
    assert.equal(res.statusCode, null);
});

// Test 12: PDF renamed as JPG
test("Test 12 - Fake JPG containing PDF is rejected", async () => {
    const req = {
        file: {
            mimetype: "image/jpeg",
            buffer: Buffer.from("%PDF-1.7 Fake PDF content"),
        },
    };

    const { res } = await runValidation(req);

    assert.equal(res.statusCode, 400);

    assert.match(
        res.body.message,
        /Invalid image content/i
    );
});

// Test 13: Invalid text file
test("Test 13 - Invalid file content is rejected", async () => {
    const req = {
        files: [
            {
                mimetype: "image/png",
                buffer: Buffer.from("This is not an image"),
            },
        ],
    };

    const { res } = await runValidation(req);

    assert.equal(res.statusCode, 400);

    assert.match(
        res.body.message,
        /Invalid image content/i
    );
});

// Test 14: No file uploaded
test("Test 14 - Request without files continues safely", async () => {
    const req = {};

    const { res, nextCalled, nextError } =
        await runValidation(req);

    assert.equal(nextCalled, true);
    assert.equal(nextError, null);
    assert.equal(res.statusCode, null);
});

// Test 15: Valid single image upload
test("Test 15 - Valid single image is accepted", async () => {
    const req = {
        file: {
            mimetype: "image/jpeg",
            buffer: validJPG,
        },
    };

    const { res, nextCalled, nextError } =
        await runValidation(req);

    assert.equal(nextCalled, true);
    assert.equal(nextError, null);
    assert.equal(res.statusCode, null);
});
