export const metadata = {
  title: 'Roadmap Vibe',
  description: 'Drag, resize, and plan your product activities on a timeline.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head />
      <body>
        {children}
      </body>
    </html>
  );
}
