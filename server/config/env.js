
const requiredEnvVariables = [
  "MONGO_URI",
  "JWT_SECRET",
  "CLIENT_URL",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",

  // Email configuration
  "EMAIL_HOST",
  "EMAIL_PORT",
  "EMAIL_SECURE",
  "EMAIL_USER",
  "EMAIL_PASS",
];

requiredEnvVariables.forEach((variable) => {
  if (!process.env[variable]) {
    console.error(`Missing required environment variable: ${variable}`);
    process.exit(1);
  }
});

// JWT secret security check
if (process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters long.");
  process.exit(1);
}

// Email port validation
if (!Number.isInteger(Number(process.env.EMAIL_PORT))) {
  console.error("EMAIL_PORT must be a valid number.");
  process.exit(1);
}

console.log("Environment variables validated successfully.");
