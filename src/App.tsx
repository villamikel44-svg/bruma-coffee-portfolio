import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Check, Clock3, Coffee, Instagram, MapPin, Menu, X } from 'lucide-react'
import { validateContact } from './lib/contact'
import { supabase, turnstileSiteKey } from './lib/supabase'

const photos = {
  hero: 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=2000&q=88',
  coffee: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1000&q=85',
  pastry: 'https://images.unsplash.com/photo-1509365465985-25d11c17e812?auto=format&fit=crop&w=1000&q=85',
  interior: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=85',
  pour: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=1200&q=85',
  pastry2: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1000&q=85',
}

const menuItems = [
  { category: 'CafÃ© de especialidad', name: 'Espresso de temporada', detail: 'Chocolate negro Â· naranja Â· Colombia', price: '2,40 â‚¬' },
  { category: 'CafÃ© de especialidad', name: 'Flat white', detail: 'Doble espresso Â· leche fresca', price: '3,60 â‚¬' },
  { category: 'CafÃ© de especialidad', name: 'V60 del dÃ­a', detail: 'Filtro lento Â· origen rotativo', price: '4,20 â‚¬' },
  { category: 'Para empezar', name: 'Tostada de masa madre', detail: 'Aguacate, limÃ³n y aceite de oliva', price: '8,50 â‚¬' },
  { category: 'Para empezar', name: 'Brioche francÃ©s', detail: 'Fruta de estaciÃ³n Â· miel de romero', price: '9,00 â‚¬' },
  { category: 'Algo dulce', name: 'Roll de canela', detail: 'Horneado aquÃ­ cada maÃ±ana', price: '4,00 â‚¬' },
]

const navLinks = [['Nuestra casa', '#casa'], ['La carta', '#carta'], ['El espacio', '#espacio'], ['EncuÃ©ntranos', '#visitanos']]

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')
  const [notice, setNotice] = useState('')
  const [turnstileToken, setTurnstileToken] = useState('')
  const [formKey, setFormKey] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)
  const [activeCategory, setActiveCategory] = useState('CafÃ© de especialidad')

  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>('[data-reveal]')
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.12 })
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!turnstileSiteKey) return
    const script = document.createElement('script')
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
    script.async = true
    script.defer = true
    script.onload = () => {
      const widget = document.getElementById('turnstile-widget')
      const api = window.turnstile
      if (widget && api) api.render(widget, { sitekey: turnstileSiteKey!, action: 'contact', callback: setTurnstileToken, 'expired-callback': () => setTurnstileToken('') })
    }
    document.head.appendChild(script)
    return () => { document.head.removeChild(script) }
  }, [formKey])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const parsed = validateContact({ name: String(form.get('name') ?? ''), email: String(form.get('email') ?? ''), message: String(form.get('message') ?? '') })
    if (!parsed.ok) {
      setStatus('error')
      setNotice(parsed.field === 'name' ? 'Escribe tu nombre (al menos 2 caracteres).' : parsed.field === 'email' ? 'Revisa el formato de tu correo.' : 'CuÃ©ntanos un poco mÃ¡s (entre 10 y 2.000 caracteres).')
      return
    }
    if (String(form.get('website') ?? '').trim()) {
      setStatus('success')
      setNotice('Gracias por escribirnos. Te responderemos pronto.')
      return
    }
    if (!supabase) {
      setStatus('error')
      setNotice('El formulario aÃºn no estÃ¡ conectado. EscrÃ­benos a hola@brumacoffee.example.')
      return
    }
    if (!turnstileToken) {
      setStatus('error')
      setNotice('Completa la verificaciÃ³n anti-spam para enviar tu mensaje.')
      return
    }

    setStatus('sending')
    setNotice('')
    const { error } = await supabase.functions.invoke('submit-contact', {
      body: { ...parsed.data, turnstileToken, website: '' },
    })
    if (error) {
      setStatus('error')
      setNotice('No se pudo enviar ahora. Prueba de nuevo en un momento.')
      return
    }
    setStatus('success')
    setNotice('Gracias por escribirnos. Te responderemos pronto.')
    formRef.current?.reset()
    setTurnstileToken('')
    setFormKey((key) => key + 1)
  }

  const categories = ['CafÃ© de especialidad', 'Para empezar', 'Algo dulce']
  const visibleItems = menuItems.filter((item) => item.category === activeCategory)

  return (
    <>
      <header className="site-header">
        <a className="wordmark" href="#inicio" aria-label="BRUMA COFFEE, inicio">BRUMA<span>COFFEE</span><i>EST. 2021 Â· MADRID</i></a>
        <nav id="primary-navigation" className={menuOpen ? 'main-nav open' : 'main-nav'} aria-label="NavegaciÃ³n principal">
          {navLinks.map(([label, href]) => <a key={label} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
          <a className="nav-cta" href="#visitanos" onClick={() => setMenuOpen(false)}>Ven a vernos <ArrowUpRight size={15} /></a>
        </nav>
        <button className="menu-toggle" aria-label={menuOpen ? 'Cerrar menÃº' : 'Abrir menÃº'} aria-controls="primary-navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
      </header>

      <main>
        <section className="hero" id="inicio" style={{ backgroundImage: `linear-gradient(90deg, rgba(25,25,20,.66) 0%, rgba(25,25,20,.22) 54%, rgba(25,25,20,.03) 100%), url('${photos.hero}')` }}>
          <div className="hero-copy">
            <p className="eyebrow light"><span /> Un pequeÃ±o refugio en Madrid</p>
            <h1><span className="hero-title-wide">Un lugar para<br />bajar <em>el ritmo.</em></span><span className="hero-title-narrow">Un lugar<br />para<span className="hero-small-break"><br /></span> bajar<br /><em>el ritmo.</em></span></h1>
            <p className="hero-lede">CafÃ© de origen, pan reciÃ©n hecho y el tiempo justo para disfrutarlo.</p>
            <a className="button button-light" href="#carta">Descubre la carta <ArrowRight size={17} /></a>
          </div>
          <div className="hero-caption"><span>40Â°25' N &nbsp; 3Â°42' W</span><span>Una pausa bien hecha.</span></div>
          <a className="scroll-cue" href="#casa" aria-label="Desplazar hacia abajo"><ArrowDown size={17} /></a>
        </section>

        <section className="intro section-pad" id="casa">
          <div className="intro-label" data-reveal><span className="eyebrow">01 / Nuestra casa</span><span className="fine-line" /></div>
          <div className="intro-copy" data-reveal>
            <h2>El dÃ­a puede<br />esperar <em>un poco.</em></h2>
            <p className="intro-lede">BRUMA naciÃ³ de una idea sencilla: que los dÃ­as tambiÃ©n necesitan espacios en blanco.</p>
            <p>Elegimos cada grano con cuidado, amasamos antes de que salga el sol y dejamos sitio para las sobremesas largas. Sin prisa, sin ceremonia. Solo cosas buenas, hechas con intenciÃ³n.</p>
            <a className="text-link" href="#visitanos">Conoce nuestro espacio <ArrowRight size={16} /></a>
          </div>
          <figure className="intro-image" data-reveal><img src={photos.coffee} alt="CafÃ© de especialidad preparado con calma" loading="lazy" /><figcaption>PequeÃ±os rituales, todos los dÃ­as.</figcaption></figure>
          <span className="intro-stamp" aria-hidden="true">BUENO<br />Y SIN<br />PRISA</span>
        </section>

        <section className="menu-section section-pad" id="carta">
          <div className="section-heading" data-reveal><div><span className="eyebrow">02 / De la casa</span><h2>Hecho aquÃ­,<br /><em>para ahora.</em></h2></div><p>Ingredientes de temporada, proveedores cercanos y una carta que cambia con los dÃ­as.</p></div>
          <div className="menu-layout" data-reveal>
            <div className="menu-tabs" role="tablist" aria-label="CategorÃ­as de carta">
              {categories.map((category) => <button key={category} role="tab" aria-selected={activeCategory === category} className={activeCategory === category ? 'menu-tab active' : 'menu-tab'} onClick={() => setActiveCategory(category)}>{category}<ArrowUpRight size={14} /></button>)}
              <p className="menu-note"><Coffee size={16} /> Leches vegetales disponibles Â· +0,50 â‚¬</p>
            </div>
            <div className="menu-items" role="tabpanel">
              {visibleItems.map((item, index) => <article className="menu-item" key={item.name}><span className="item-index">0{index + 1}</span><div><h3>{item.name}</h3><p>{item.detail}</p></div><span className="item-price">{item.price}</span></article>)}
              <p className="menu-footnote">Nuestra carta es pequeÃ±a a propÃ³sito. PregÃºntanos por lo que acaba de salir del horno.</p>
            </div>
          </div>
          <div className="menu-photo" data-reveal><img src={photos.pastry} alt="ReposterÃ­a artesanal reciÃ©n horneada" loading="lazy" /><p>Un poco de dulce<br />siempre viene bien.</p></div>
        </section>

        <section className="gallery-section" id="espacio">
          <div className="gallery-heading section-pad" data-reveal><span className="eyebrow">03 / Dentro de BRUMA</span><h2>Un rincÃ³n para<br /><em>quedarse.</em></h2><p>Luz de maÃ±ana, mesas compartidas y cafÃ© que huele desde la calle.</p></div>
          <div className="gallery-grid"><figure className="gallery-large" data-reveal><img src={photos.interior} alt="Interior luminoso de la cafeterÃ­a BRUMA" loading="lazy" /><figcaption>Un sitio familiar, aunque sea la primera vez.</figcaption></figure><figure className="gallery-small" data-reveal><img src={photos.pour} alt="PreparaciÃ³n manual de cafÃ© filtrado" loading="lazy" /><figcaption>Cada taza, a su tiempo.</figcaption></figure><figure className="gallery-small second" data-reveal><img src={photos.pastry2} alt="Hojaldre dorado de la vitrina" loading="lazy" /><figcaption>Horneamos cada maÃ±ana.</figcaption></figure></div>
        </section>

        <section className="visit-section section-pad" id="visitanos">
          <div className="visit-copy" data-reveal><span className="eyebrow">04 / AquÃ­ te esperamos</span><h2>La puerta<br />estÃ¡ <em>abierta.</em></h2><p className="visit-lede">Pasa a por un cafÃ©. SiÃ©ntate un rato. Haz de este sitio un poco tuyo.</p><div className="visit-details"><div><MapPin size={17} /><p><strong>Calle Bruma, 18</strong><br />MalasaÃ±a Â· Madrid</p></div><div><Clock3 size={17} /><p><strong>Lun â€” Vie</strong> &nbsp; 08:00 â€” 18:00<br /><strong>SÃ¡b â€” Dom</strong> &nbsp; 09:00 â€” 17:00</p></div></div><a className="text-link" href="https://maps.google.com/?q=Calle+Bruma+18+Madrid" target="_blank" rel="noreferrer">CÃ³mo llegar <ArrowUpRight size={15} /></a></div>
          <form className="contact-form" onSubmit={handleSubmit} ref={formRef} data-reveal>
            <span className="eyebrow">Â¿Tienes algo en mente?</span><h3>EscrÃ­benos.</h3><p>Nos encantarÃ¡ leerte. Respondemos en cuanto tengamos un momento tranquilo.</p>
            <label>Tu nombre<input name="name" autoComplete="name" placeholder="Â¿CÃ³mo te llamas?" minLength={2} maxLength={80} required /></label>
            <label>Tu correo<input name="email" type="email" autoComplete="email" placeholder="hola@ejemplo.com" maxLength={254} required /></label>
            <label>Tu mensaje<textarea name="message" placeholder="CuÃ©ntanos lo que quierasâ€¦" minLength={10} maxLength={2000} rows={3} required /></label>
            <label className="honeypot" aria-hidden="true">Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
            {turnstileSiteKey && <div key={formKey} id="turnstile-widget" className="turnstile" />}
            <button className="button button-dark" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Enviandoâ€¦' : 'Enviar mensaje'} <ArrowRight size={16} /></button>
            <div className={`form-notice ${status}`} aria-live="polite">{status === 'success' && <Check size={15} />}{notice}</div>
          </form>
        </section>
      </main>

      <footer className="site-footer"><div className="footer-main"><a className="wordmark footer-brand" href="#inicio">BRUMA<span>COFFEE</span><i>EST. 2021 Â· MADRID</i></a><p>Un pequeÃ±o refugio<br />en medio de todo.</p><a className="social-link" href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={19} /></a></div><div className="footer-bottom"><span>Â© 2026 BRUMA COFFEE</span><span>Hecho con calma en Madrid</span><a href="#inicio">Volver arriba â†‘</a></div></footer>
    </>
  )
}

type TurnstileRenderOptions = {
  sitekey: string
  action: 'contact'
  callback: (token: string) => void
  'expired-callback': () => void
}

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: TurnstileRenderOptions) => string
    }
  }
}

export default App


