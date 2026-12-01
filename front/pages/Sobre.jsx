import Card from '../components/Card'
import fotoMarcos from '../../img/imagem.marcos(1).jpg'

function Sobre({ onNavigate }) {
  const alunos = [
    { nome: 'Marcos Quiozini', foto: fotoMarcos },
    { nome: 'Leide Francisca', foto: '/img/imagem.leide.jpg' },
    { nome: 'Pablo Neres', foto: '/img/imagem.pabloneres(1).jpg' },
    { nome: 'Giovanna Pires', foto: '/img/imagem.giovannapires.jpg' },
    { nome: 'Alexandre Riquelme', foto: '/img/imagem.alexanderriquelme(1).jpg' },
  ]

  const professores = [
    { nome: 'Professor Muller', foto: '/img/imagem.professormuller.jpg' },
  ]

  return (
    <>
      <main className="about-page">
        <button className="page-back" type="button" onClick={() => onNavigate('/home')}>
          Voltar para Home
        </button>

        <section className="about-hero">
          <span className="section-label">The definers</span>
          <h1>Quem construiu o Vestibular+</h1>
          <p>
            Um projeto pensado para deixar a rotina de estudo mais objetiva,
            bonita e fácil de navegar.
          </p>
        </section>

        <section className="people-section">
          <div className="section-heading">
            <span className="section-label">Equipe</span>
            <h2>Criadores</h2>
          </div>
          <div className="people-grid">
            {alunos.map((pessoa) => (
              <Card key={pessoa.nome} nome={pessoa.nome} foto={pessoa.foto} />
            ))}
          </div>
        </section>

        <section className="people-section">
          <div className="section-heading">
            <span className="section-label">Orientação</span>
            <h2>Professor</h2>
          </div>
          <div className="people-grid people-grid-centered">
            {professores.map((pessoa, index) => (
              <Card key={`prof-${index}`} nome={pessoa.nome} foto={pessoa.foto} />
            ))}
          </div>
        </section>
      </main>

      <footer>
        <p>Copyright 2026 The Definers | Vestibular+ <strong> Matemática focada em Estatística</strong></p>
      </footer>
    </>
  )
}

export default Sobre
