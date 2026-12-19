// Uploads a tutorial video to the Storage bucket (tutorialVideos/...) with a
// Firebase download token and prints the permanent URL to paste into
// ERA_VIDEO_TUTORIALS_SRC in public/index.html. This keeps the video OUT of
// public/, so every `firebase deploy --only hosting` no longer re-uploads it
// as part of a new Hosting version (~104 MB per deploy).
//
//   $env:GOOGLE_APPLICATION_CREDENTIALS = "...\keycard-app\Key\key.json"
//   node scripts/upload-tutorial-video.js "Video/Keycard/Activate/Keycard - Activate - 1 Card - 002-compressed.mp4" Keycard-Activate-1-Card-002.mp4
//
// Writes to the live bucket. Refuses to overwrite an existing object.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const admin = require(path.join(__dirname, "..", "functions", "node_modules", "firebase-admin"));

const BUCKET = "keycard-helpdesk.firebasestorage.app";
const [localPath, destName] = process.argv.slice(2);
if (!localPath || !destName) {
  console.error('Usage: node scripts/upload-tutorial-video.js "<local file>" <dest-file-name.mp4>');
  process.exit(1);
}
const dest = "tutorialVideos/" + destName.replace(/[^a-zA-Z0-9._-]/g, "_");

admin.initializeApp({ projectId: "keycard-helpdesk" });
(async () => {
  const file = admin.storage().bucket(BUCKET).file(dest);
  const [exists] = await file.exists();
  if (exists) throw new Error(dest + " already exists - not overwriting");
  const token = crypto.randomUUID();
  await new Promise((resolve, reject) =>
    fs
      .createReadStream(localPath)
      .pipe(
        file.createWriteStream({
          resumable: true,
          contentType: "video/mp4",
          metadata: { cacheControl: "public, max-age=31536000", metadata: { firebaseStorageDownloadTokens: token } },
        })
      )
      .on("finish", resolve)
      .on("error", reject)
  );
  const [meta] = await file.getMetadata();
  console.log("Uploaded", meta.size, "bytes to gs://" + BUCKET + "/" + dest);
  console.log("\nURL for ERA_VIDEO_TUTORIALS_SRC:\n" + `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(dest)}?alt=media&token=${token}`);
})().catch((e) => {
  console.error("Failed:", e.message);
  process.exit(1);
});
