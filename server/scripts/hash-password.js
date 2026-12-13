import bcrypt from 'bcryptjs';
const password = process.argv[2];
if (!password || password.length < 12) {
  console.error(
    'Provide a strong password of at least 12 characters: npm run admin:hash --workspace server -- "your-long-password"',
  );
  process.exit(1);
}
console.log(await bcrypt.hash(password, 12));
