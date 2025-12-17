/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { turbo: false }, // Turbopack kapalı; stabil webpack
  
  async redirects() {
    return [
      {
        source: "/pharmacy/definitions/stock-level",
        destination: "/pharmacy/definitions/stock-levels",
        permanent: false, // geliştirirken 302; istersen true yapıp 308 kalıcı yönlendirme
      },
    ];
  },
};

export default nextConfig;