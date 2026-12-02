import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    ListObjectsV2Command,
    CopyObjectCommand,
    DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";


if (!process.env.ACCESS_KEY_ID || !process.env.SECRET_ACCESS_KEY) {
    throw new Error("Missing critical AWS credentials in environment variables.");
}

const s3 = new S3Client({
    region: "auto",
    endpoint: process.env.API_URL,
    credentials: {
        accessKeyId: process.env.ACCESS_KEY_ID,
        secretAccessKey: process.env.SECRET_ACCESS_KEY,
    },
});

export async function createFolder(bucketName: string, folderPath: string) {
    const key = folderPath.endsWith("/") ? folderPath : `${folderPath}/`;

    const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        ContentLength: 0,
    });

    const response = await s3.send(command);
    return response.$metadata;
}

export async function getReadFileUrl(bucketName: string, key: string) {
    const command = new GetObjectCommand({ Bucket: bucketName, Key: key });
    return await getSignedUrl(s3 as any, command, { expiresIn: 1000 });
}

export async function getPutFileUrl(bucketName: string, key: string) {
    const command = new PutObjectCommand({ Bucket: bucketName, Key: key });
    return await getSignedUrl(s3 as any, command, { expiresIn: 3600 });
}

export async function listFiles(bucketName: string, prefix?: string) {
    const command = new ListObjectsV2Command({
        Bucket: bucketName,
        Prefix: prefix,
    });
    const objList = await s3.send(command);

    return (
        objList.Contents
            ?.map((obj) => obj.Key)
            .filter((key): key is string => Boolean(key)) ?? []
    );
}

export async function copyFolder(
    bucketName: string,
    sourcePrefix: string,
    destinationPrefix: string
) {
    const objects = await s3.send(
        new ListObjectsV2Command({
            Bucket: bucketName,
            Prefix: sourcePrefix,
        })
    );

    await Promise.all(
        (objects.Contents ?? []).map(async (object) => {
            if (!object.Key) return;

            const relativePath = object.Key.replace(sourcePrefix, "");
            const destinationKey = `${destinationPrefix}${relativePath}`;

            await s3.send(
                new CopyObjectCommand({
                    Bucket: bucketName,
                    CopySource: `${bucketName}/${object.Key}`,
                    Key: destinationKey,
                })
            );
        })
    );
}

export async function deleteFile(bucketName: string, key: string) {
    const command = new DeleteObjectCommand({
        Bucket: bucketName,
        Key: key,
    });
    const response = await s3.send(command);
    return response.$metadata;
}

export async function deleteFolder(bucketName: string, prefix: string) {
    const objects = await s3.send(
        new ListObjectsV2Command({
            Bucket: bucketName,
            Prefix: prefix,
        })
    );

    await Promise.all(
        (objects.Contents ?? []).map(async (object) => {
            if (!object.Key) return;
            await s3.send(
                new DeleteObjectCommand({
                    Bucket: bucketName,
                    Key: object.Key,
                })
            );
        })
    );
}

// export async function createUserBucket(bucketName: string) {
//     const command = new CreateBucketCommand({
//         Bucket: bucketName,
//     });

//     const res = await s3.send(command);
//     return res.$metadata;
// }

// export async function deleteBucket(bucketname: string) {
//     const command = new DeleteBucketCommand({
//         Bucket: bucketname
//     });
//     const res = await s3.send(command);
//     return res.$metadata;
// }

// export async function copyObject(destinationbucket: string, source: string, key: string) {
//     const input = {
//         Bucket: destinationbucket,
//         CopySource: source,
//         Key: key
//     };
//     const command = new CopyObjectCommand(input);
//     const response = await s3.send(command);
//     return response;
// }

// export async function copyFolder(
//     sourceBucket: string,
//     sourcePrefix: string,
//     destinationBucket: string
// ) {
//     const objects = await s3.send(
//         new ListObjectsV2Command({
//             Bucket: sourceBucket,
//             Prefix: sourcePrefix,
//         })
//     );

//     await Promise.all(
//         (objects.Contents ?? []).map(async (object) => {
//             if (!object.Key) return;

//             await s3.send(
//                 new CopyObjectCommand({
//                     Bucket: destinationBucket,
//                     CopySource: `${sourceBucket}/${object.Key}`,
//                     Key: object.Key,
//                 })
//             );
//         })
//     );
// }

// export async function getReadFileUrl(bucketname: string, key: string) {
//     const getUrl = await getSignedUrl(
//         s3 as any,
//         new GetObjectCommand({ Bucket: bucketname, Key: key }),
//         { expiresIn: 1000 },
//     );
//     return getUrl;
// }

// export async function getPutFileUrl(bucketname: string, key: string) {
//     const putUrl = await getSignedUrl(
//         s3 as any,
//         new PutObjectCommand({
//             Bucket: bucketname,
//             Key: key,
//         }),
//         { expiresIn: 3600 },
//     );
//     return putUrl;
// }

// export async function listFiles(lang: string) {
//     const objList = await s3.send(new ListObjectsV2Command({ Bucket: `codenest` }))

//     let files: string[] = [];
//     objList.Contents?.forEach((currVal) => {
//         if (currVal.Key) {
//             files.push(currVal.Key)
//         }
//         const substr = `${lang}/`
//         files = files.filter(word => word.includes(substr));
//     })
//     return files;
// }

// export async function listFiles(
//     bucketName: string,
//     prefix?: string
// ) {
//     const objList = await s3.send(
//         new ListObjectsV2Command({
//             Bucket: bucketName,
//             Prefix: prefix,
//         })
//     );

//     return (
//         objList.Contents
//             ?.map(obj => obj.Key)
//             .filter((key): key is string => Boolean(key))
//         ?? []
//     );
// }