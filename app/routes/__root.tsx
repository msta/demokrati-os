import { createRootRoute, HeadContent, Outlet, Scripts } from '@tanstack/react-router'
import { Footer } from '../components/layout/Footer'
import { Navigation } from '../components/layout/Navigation'
import appCss from '../styles/app.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Demokrati OS — Forstå det danske samfund' },
      { name: 'description', content: 'Udforsk dansk samfund og politik gennem data og visualiseringer. Gør komplekse emner tilgængelige for alle borgere.' },
      { property: 'og:title', content: 'Demokrati OS' },
      { property: 'og:description', content: 'Forstå det danske samfund gennem data og indsigt' },
      { property: 'og:type', content: 'website' },
      { property: 'og:locale', content: 'da_DK' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
      },
    ],
  }),
  component: RootComponent,
})

function RootComponent() {
  return (
    <html lang="da">
      <head>
        <HeadContent />
      </head>
      <body className="flex min-h-screen flex-col bg-white text-primary-900 antialiased">
        <a href="#main-content" className="skip-to-content">
          Spring til indhold
        </a>
        <Navigation />
        <Outlet />
        <Footer />
        <Scripts />
      </body>
    </html>
  )
}
