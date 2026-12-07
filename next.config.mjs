/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      {
        source: "/legacy",
        destination: "/",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
