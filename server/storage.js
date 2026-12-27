import mongoose from "mongoose";

const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: "pdfs" });

export const saveFile = (name, buffer) =>
    new Promise((resolve, reject) => {
        bucket().openUploadStream(name).on("finish", resolve).on("error", reject).end(buffer);
    });

export const sendFile = (name, res) => {
    res.type("application/pdf");
    bucket()
        .openDownloadStreamByName(name)
        .on("error", () => (res.headersSent ? res.destroy() : res.status(404).json({ error: "File not found" })))
        .pipe(res);
};

export const deleteFile = async (name) => {
    for await (const file of bucket().find({ filename: name })) await bucket().delete(file._id);
};