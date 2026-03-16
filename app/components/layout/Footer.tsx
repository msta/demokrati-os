export function Footer() {
  return (
    <footer className="mt-auto border-t border-primary-100 bg-primary-50">
      <div className="mx-auto max-w-[var(--container-max)] px-4 py-8 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-3">
          <div>
            <h3 className="text-sm font-semibold text-primary-900">Datakilder</h3>
            <ul className="mt-2 space-y-1 text-sm text-primary-600">
              <li>
                <a
                  href="https://www.dst.dk/da/Statistik/brug-statistikken/muligheder-i-statistikbanken"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary-800"
                >
                  Danmarks Statistik
                </a>
              </li>
              <li>
                <a
                  href="https://oda.ft.dk"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary-800"
                >
                  Folketinget (ODA)
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-primary-900">Om platformen</h3>
            <p className="mt-2 text-sm text-primary-600">
              Demokrati OS gør komplekse samfundsdata tilgængelige og forståelige for alle borgere.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-primary-900">Kildekode</h3>
            <a
              href="https://github.com/mstajnborg/demokrati-os"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm text-primary-600 hover:text-primary-800"
            >
              GitHub
            </a>
          </div>
        </div>

        <div className="mt-8 border-t border-primary-200 pt-4 text-center text-xs text-primary-500">
          <p>Data opdateret løbende. Alle data stammer fra offentlige kilder.</p>
        </div>
      </div>
    </footer>
  )
}
