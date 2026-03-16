import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/om')({
  head: () => ({
    meta: [
      { title: 'Om — Demokrati OS' },
      { name: 'description', content: 'Læs om Demokrati OS: mission, metode, datakilder og den åbne kildekode bag platformen.' },
      { property: 'og:title', content: 'Om Demokrati OS' },
      { property: 'og:description', content: 'Mission, metode og datakilder bag Demokrati OS' },
      { property: 'og:url', content: 'https://demokrati-os.dk/om' },
    ],
  }),
  component: AboutPage,
})

function AboutPage() {
  return (
    <main id="main-content" className="mx-auto max-w-[var(--container-max)] px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold text-primary-900">Om Demokrati OS</h1>

      <section className="mt-8 max-w-prose">
        <h2 className="text-xl font-semibold text-primary-900">Mission</h2>
        <p className="mt-3 text-primary-700 leading-relaxed">
          Demokrati OS er skabt for at gøre komplekse samfundsdata tilgængelige og forståelige
          for alle borgere. Vi tror på, at et stærkt demokrati kræver informerede borgere —
          og at data kan hjælpe os med at forstå de udfordringer, vores samfund står overfor.
        </p>
        <p className="mt-3 text-primary-700 leading-relaxed">
          Platformen samler data fra offentlige kilder som Danmarks Statistik og Folketingets
          åbne data (ODA) og præsenterer dem i interaktive visualiseringer med forklarende kontekst.
        </p>
      </section>

      <section className="mt-10 max-w-prose">
        <h2 className="text-xl font-semibold text-primary-900">Metode</h2>
        <ul className="mt-3 space-y-2 text-primary-700">
          <li className="flex gap-2">
            <span className="mt-1 block h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary-400" />
            <span>
              <strong>Offentlige data:</strong> Alle data stammer fra offentligt tilgængelige
              kilder og kan verificeres af enhver.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="mt-1 block h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary-400" />
            <span>
              <strong>Kontekstualisering:</strong> Hver visualisering ledsages af forklarende
              tekst, der hjælper med at forstå dataens betydning.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="mt-1 block h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary-400" />
            <span>
              <strong>Tilgængelighed:</strong> Platformen er designet til at være tilgængelig
              for alle, uanset teknisk baggrund eller funktionsnedsættelse.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="mt-1 block h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary-400" />
            <span>
              <strong>Åben kildekode:</strong> Koden er åben og tilgængelig på GitHub, så alle
              kan bidrage og verificere.
            </span>
          </li>
        </ul>
      </section>

      <section className="mt-10 max-w-prose">
        <h2 className="text-xl font-semibold text-primary-900">Datakilder</h2>
        <div className="mt-3 space-y-3">
          <div className="rounded-lg border border-primary-100 p-4">
            <h3 className="font-medium text-primary-900">Danmarks Statistik</h3>
            <p className="mt-1 text-sm text-primary-600">
              Befolkningsdata, arbejdsmarkedsstatistik, sundhedsudgifter og boligpriser via
              StatBank API.
            </p>
            <a
              href="https://www.dst.dk/da/Statistik/brug-statistikken/muligheder-i-statistikbanken"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm text-primary-600 underline hover:text-primary-800"
            >
              www.dst.dk
            </a>
          </div>
          <div className="rounded-lg border border-primary-100 p-4">
            <h3 className="font-medium text-primary-900">Folketingets Åbne Data (ODA)</h3>
            <p className="mt-1 text-sm text-primary-600">
              Politikerdata, afstemningsresultater, taler og lovforslag via ODA API.
            </p>
            <a
              href="https://oda.ft.dk"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm text-primary-600 underline hover:text-primary-800"
            >
              oda.ft.dk
            </a>
          </div>
        </div>
      </section>

      <section className="mt-10 max-w-prose">
        <h2 className="text-xl font-semibold text-primary-900">Skaber</h2>
        <p className="mt-3 text-primary-700 leading-relaxed">
          Demokrati OS er skabt af MSJ som et personligt projekt for at udforske og
          formidle de udfordringer, det danske demokrati og samfund står overfor.
          Projektet er åbent for bidrag og forslag.
        </p>
        <a
          href="https://github.com/mstajnborg/demokrati-os"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block rounded-lg bg-primary-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-800"
        >
          Se kildekode på GitHub
        </a>
      </section>
    </main>
  )
}
