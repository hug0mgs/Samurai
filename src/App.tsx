import { catalog } from './catalog/catalog';

export function App() {
  return (
    <main>
      <header>
        <p>Samurai</p>
        <h1>Laboratório de Streaming</h1>
      </header>

      <section aria-labelledby="catalog-heading">
        <h2 id="catalog-heading">Vídeo de referência</h2>
        <ul>
          {catalog.map((video) => (
            <li key={video.id}>{video.title}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
