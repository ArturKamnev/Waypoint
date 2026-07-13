const origin = process.env.APP_URL ?? "http://127.0.0.1:3000"

const checks = [
  ["/api/health", 200],
  ["/api/ready", 200],
]

for (const [path, expectedStatus] of checks) {
  const response = await fetch(new URL(path, origin))

  if (response.status !== expectedStatus) {
    throw new Error(`${path} returned ${response.status}; expected ${expectedStatus}`)
  }

  console.log(`${path}: ${response.status}`)
}
