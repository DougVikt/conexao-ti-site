// Teste de acesso a download ao blaze
import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.join(process.cwd(), ".env.local") });

import {S3Client, PutObjectCommand, GetObjectCommand} from "@aws-sdk/client-s3";


const s3 = new S3Client({
  endpoint: process.env.B2_ENDPOINT!,
  region: process.env.B2_REGION!,
  credentials: {
    accessKeyId: process.env.B2_APPLICATION_KEY_ID!,
    secretAccessKey: process.env.B2_APPLICATION_KEY!,
  },
});

async function main() {
  // Teste de upload
  await s3.send(new PutObjectCommand({
    Bucket: process.env.B2_BUCKET_NAME!,
    Key: "teste/hello.txt",
    Body: "conteúdo de teste",
  }));
  console.log("Upload OK"); 

  // Teste de download
  const result = await s3.send(new GetObjectCommand({
    Bucket: process.env.B2_BUCKET_NAME!,
    Key: "teste/hello.txt",
  }));
  const texto = await result.Body!.transformToString();
  console.log("Download OK:", texto); 
 
}

main().catch(console.error);