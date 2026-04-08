import * as readline from 'readline';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const { projectId, orgId } = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../.vercel/project.json'), 'utf8'),
);

const token = process.env.VERCEL_TOKEN;
if (!token) {
  console.error('Error: VERCEL_TOKEN is not set. Add it to .env.local.');
  process.exit(1);
}

function randomSuffix(length: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.randomBytes(length);
  return Array.from(bytes)
    .map((b) => chars[b % chars.length])
    .join('');
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q: string) => new Promise<string>((resolve) => rl.question(q, resolve));

async function main() {
  const slug = (await ask('Slug (e.g. soccer): ')).trim();
  const url = (await ask('Source URL: ')).trim();
  rl.close();

  const suffix = randomSuffix(6);
  const key = `OPTICS_FEED_${slug}_${suffix}`;

  const res = await fetch(`https://api.vercel.com/v10/projects/${projectId}/env?teamId=${orgId}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      key,
      value: url,
      type: 'plain',
      target: ['production', 'preview', 'development'],
    }),
  });

  if (!res.ok) {
    const err = await res.json();
    console.error(`Error: ${err.error?.message ?? res.statusText}`);
    process.exit(1);
  }

  console.log(`\nCreated: ${key}`);
  console.log(`Subscriber URL: /api/calendar/${slug}_${suffix}`);
}

main();
