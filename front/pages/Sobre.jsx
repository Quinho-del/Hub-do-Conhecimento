import Card from '../components/Card'
import mulluer from '/public/img/imagem.professormuller.jpg'
import leide from '/public/img/imagem.leide.jpg'
import pablo from '/public/img/imagem.pablo.jpg'
import giovanna from '/public/img/imagem.giovannapires.jpg'
import alexandre from '/public/img/imagem.alexandreriquelme.jpg'
import marcos from '/public/img/imagem.marcos.jpg'

function Sobre({ onNavigate }) {
  const alunos = [
    { nome: 'Marcos Quiozini', foto: marcos },
    { nome: 'Leide Francisca', foto: leide },
    { nome: 'Pablo Neres', foto: pablo },
    { nome: 'Giovanna Pires', foto: giovanna },
    { nome: 'Alexandre Riquelme', foto: alexandre },
  ]

  const professores = [
    { nome: 'Professor Muller', foto: mulluer },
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
