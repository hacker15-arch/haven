import { useRef, useEffect, useState } from "react";
import { Link } from "wouter";
import { motion, useScroll, useTransform, useInView, AnimatePresence } from "framer-motion";
import { Building2, Shield, Zap, Star, ArrowRight, CheckCircle2, Menu, X } from "lucide-react";

const PHOTOS = [
  {
    url: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80",
    label: "Sky Tower Residences",
    tag: "Luxury",
  },
  {
    url: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
    label: "The Westfield Homes",
    tag: "Family",
  },
  {
    url: "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=800&q=80",
    label: "Urban Loft District",
    tag: "Modern",
  },
  {
    url: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=800&q=80",
    label: "The Landmark Suites",
    tag: "Premium",
  },
  {
    url: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80",
    label: "Meridian Apartments",
    tag: "Central",
  },
  {
    url: "https://images.unsplash.com/photo-1486325212027-8081e485255e?auto=format&fit=crop&w=800&q=80",
    label: "The Pinnacle",
    tag: "Executive",
  },
];

const FEATURES = [
  {
    icon: <Zap className="h-6 w-6" />,
    title: "Real-Time Updates",
    desc: "Instant notifications for maintenance requests, booking confirmations, and property announcements — always in the loop.",
  },
  {
    icon: <Shield className="h-6 w-6" />,
    title: "Maintenance Tracking",
    desc: "Submit, track, and resolve maintenance tickets with photo uploads, priority levels, and live status updates.",
  },
  {
    icon: <Building2 className="h-6 w-6" />,
    title: "Amenity Booking",
    desc: "Reserve the rooftop terrace, gym, pool, or meeting rooms in seconds — with real-time availability checks.",
  },
];

const STATS = [
  { value: "500+", label: "Properties Managed" },
  { value: "12k+", label: "Happy Tenants" },
  { value: "98%", label: "Satisfaction Rate" },
  { value: "24/7", label: "Support Available" },
];

const TESTIMONIALS = [
  {
    name: "Sarah M.",
    role: "Property Owner",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=80&q=80",
    text: "Haven has completely transformed how I manage my properties. Maintenance requests used to pile up — now everything is tracked automatically.",
  },
  {
    name: "James L.",
    role: "Tenant",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80",
    text: "Booking the gym or rooftop terrace takes 10 seconds. I love being able to see live availability instead of calling the office.",
  },
  {
    name: "Priya K.",
    role: "Building Manager",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=80&q=80",
    text: "The analytics dashboard gives me a clear picture of tenant activity, maintenance trends, and amenity usage every morning.",
  },
];

function FloatingCard({ delay = 0, x = 0, y = 0, rotate = 0, children }: {
  delay?: number; x?: number; y?: number; rotate?: number; children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      style={{ x, y, rotate }}
      className="absolute"
    >
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 4 + delay, repeat: Infinity, ease: "easeInOut", delay: delay * 0.5 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

function Scene3D() {
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      setMouse({
        x: (e.clientX / window.innerWidth - 0.5) * 20,
        y: (e.clientY / window.innerHeight - 0.5) * -20,
      });
    };
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, []);

  return (
    <div className="relative w-full h-[520px] flex items-center justify-center" style={{ perspective: 1000 }}>
      <motion.div
        animate={{ rotateX: mouse.y * 0.3, rotateY: mouse.x * 0.3 }}
        transition={{ type: "spring", stiffness: 80, damping: 20 }}
        className="relative w-[340px] h-[400px]"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Main building card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 rounded-3xl overflow-hidden shadow-2xl"
        >
          <img
            src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=700&q=80"
            alt="Modern apartment building"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6">
            <p className="text-white/70 text-xs font-medium uppercase tracking-widest mb-1">Featured Property</p>
            <p className="text-white text-xl font-bold">Sky Tower Residences</p>
            <div className="flex items-center gap-1 mt-2">
              {[1,2,3,4,5].map(i => <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />)}
              <span className="text-white/60 text-xs ml-1">4.9 · 128 reviews</span>
            </div>
          </div>
        </motion.div>

        {/* Floating stat card top-right */}
        <FloatingCard delay={0.3} x={160} y={-60} rotate={8}>
          <div className="bg-white rounded-2xl shadow-xl p-4 w-40 border border-slate-100">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              </div>
              <span className="text-xs font-semibold text-slate-500">Maintenance</span>
            </div>
            <p className="text-2xl font-bold text-slate-800">98%</p>
            <p className="text-xs text-emerald-600 font-medium mt-0.5">Resolved on time</p>
          </div>
        </FloatingCard>

        {/* Floating booking card bottom-right */}
        <FloatingCard delay={0.5} x={170} y={220} rotate={-6}>
          <div className="bg-white rounded-2xl shadow-xl p-4 w-44 border border-slate-100">
            <p className="text-xs font-semibold text-slate-500 mb-2">Next Booking</p>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-teal-700 flex items-center justify-center flex-shrink-0">
                <Building2 className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800 leading-tight">Rooftop Pool</p>
                <p className="text-xs text-slate-400">Today · 4:00 PM</p>
              </div>
            </div>
          </div>
        </FloatingCard>

        {/* Floating tenants card left */}
        <FloatingCard delay={0.7} x={-140} y={80} rotate={-10}>
          <div className="bg-teal-700 rounded-2xl shadow-xl p-4 w-36 border border-teal-600">
            <p className="text-xs font-semibold text-teal-200 mb-2">Active Tenants</p>
            <p className="text-3xl font-bold text-white">248</p>
            <p className="text-xs text-teal-300 mt-0.5">↑ 12% this month</p>
          </div>
        </FloatingCard>
      </motion.div>
    </div>
  );
}

function SectionHeading({ label, title, sub }: { label: string; title: string; sub: string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  return (
    <div ref={ref} className="text-center mb-14">
      <motion.p
        initial={{ opacity: 0, y: 10 }} animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5 }}
        className="text-sm font-semibold text-teal-600 uppercase tracking-widest mb-3"
      >{label}</motion.p>
      <motion.h2
        initial={{ opacity: 0, y: 16 }} animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="text-4xl md:text-5xl font-bold text-slate-900 mb-4"
      >{title}</motion.h2>
      <motion.p
        initial={{ opacity: 0, y: 12 }} animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="text-lg text-slate-500 max-w-xl mx-auto"
      >{sub}</motion.p>
    </div>
  );
}

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const heroRef = useRef(null);
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 400], [0, -80]);
  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0]);

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      {/* ── NAV ── */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-teal-700 rounded-lg flex items-center justify-center">
              <Building2 className="h-4 w-4 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-900 tracking-tight">Haven</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            {["Features", "Properties", "Testimonials"].map(item => (
              <a key={item} href={`#${item.toLowerCase()}`}
                className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">
                {item}
              </a>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <Link href="/login">
              <button className="text-sm font-medium text-slate-600 hover:text-slate-900 px-4 py-2 rounded-lg transition-colors">
                Sign in
              </button>
            </Link>
            <Link href="/register">
              <button className="text-sm font-medium bg-teal-700 text-white px-4 py-2 rounded-lg hover:bg-teal-800 transition-colors">
                Get started
              </button>
            </Link>
          </div>

          <button className="md:hidden p-2" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-slate-100 bg-white px-6 py-4 space-y-3"
            >
              {["Features", "Properties", "Testimonials"].map(item => (
                <a key={item} href={`#${item.toLowerCase()}`}
                  onClick={() => setMenuOpen(false)}
                  className="block text-sm font-medium text-slate-600">
                  {item}
                </a>
              ))}
              <div className="pt-2 flex flex-col gap-2">
                <Link href="/login"><button className="w-full text-sm font-medium border border-slate-200 rounded-lg py-2">Sign in</button></Link>
                <Link href="/register"><button className="w-full text-sm font-medium bg-teal-700 text-white rounded-lg py-2">Get started</button></Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* ── HERO ── */}
      <section ref={heroRef} className="pt-24 pb-16 min-h-screen flex items-center bg-gradient-to-br from-slate-50 via-white to-teal-50/40 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center w-full">
          {/* Left text */}
          <motion.div style={{ y: heroY, opacity: heroOpacity }}>
            <motion.div
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 bg-teal-50 border border-teal-100 rounded-full px-4 py-1.5 mb-8"
            >
              <span className="w-2 h-2 bg-teal-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium text-teal-700">Now managing 500+ properties</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }}
              className="text-5xl md:text-6xl lg:text-7xl font-bold text-slate-900 leading-[1.05] mb-6"
            >
              Property<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-teal-800">
                management
              </span>
              <br />reimagined.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }}
              className="text-lg text-slate-500 leading-relaxed mb-10 max-w-lg"
            >
              Haven connects tenants and property owners on one modern platform — maintenance tracking, amenity booking, and real-time communication in a single dashboard.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <Link href="/register">
                <button className="group flex items-center gap-2 bg-teal-700 text-white px-7 py-3.5 rounded-xl font-semibold text-sm hover:bg-teal-800 transition-all shadow-lg shadow-teal-700/20">
                  Start for free
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </Link>
              <Link href="/login">
                <button className="flex items-center gap-2 border border-slate-200 text-slate-700 px-7 py-3.5 rounded-xl font-semibold text-sm hover:bg-slate-50 transition-colors">
                  Sign in to dashboard
                </button>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.7, delay: 0.5 }}
              className="flex items-center gap-6 mt-10"
            >
              <div className="flex -space-x-2">
                {[
                  "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=40&q=80",
                  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=40&q=80",
                  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=40&q=80",
                  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=40&q=80",
                ].map((src, i) => (
                  <img key={i} src={src} alt="" className="w-8 h-8 rounded-full border-2 border-white object-cover" />
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1">
                  {[1,2,3,4,5].map(i => <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />)}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Loved by 12,000+ tenants & owners</p>
              </div>
            </motion.div>
          </motion.div>

          {/* Right 3D scene */}
          <div className="hidden lg:block">
            <Scene3D />
          </div>
        </div>
      </section>

      {/* ── STATS ── */}
      <section className="py-14 bg-teal-700">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map((s, i) => {
            const ref = useRef(null);
            const inView = useInView(ref, { once: true });
            return (
              <motion.div
                key={s.label} ref={ref}
                initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="text-center"
              >
                <p className="text-4xl font-bold text-white mb-1">{s.value}</p>
                <p className="text-sm text-teal-200">{s.label}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ── PROPERTIES GRID ── */}
      <section id="properties" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeading
            label="Our Properties"
            title="Exceptional spaces, expertly managed"
            sub="From urban lofts to luxury towers — Haven powers buildings that tenants love."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {PHOTOS.map((photo, i) => {
              const ref = useRef(null);
              const inView = useInView(ref, { once: true, margin: "-60px" });
              return (
                <motion.div
                  key={photo.label} ref={ref}
                  initial={{ opacity: 0, y: 30, scale: 0.97 }}
                  animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
                  transition={{ duration: 0.6, delay: (i % 3) * 0.12, ease: [0.22, 1, 0.36, 1] }}
                  className={`group relative rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-shadow cursor-pointer ${i === 0 ? "sm:col-span-2 lg:col-span-1" : ""} ${i === 3 ? "lg:col-span-2" : ""}`}
                  style={{ height: i === 3 ? 280 : 320 }}
                >
                  <img
                    src={photo.url}
                    alt={photo.label}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute top-4 left-4">
                    <span className="text-xs font-semibold bg-white/20 backdrop-blur-sm text-white px-3 py-1 rounded-full border border-white/20">
                      {photo.tag}
                    </span>
                  </div>
                  <div className="absolute bottom-5 left-5">
                    <p className="text-white font-bold text-lg leading-tight">{photo.label}</p>
                    <p className="text-white/60 text-xs mt-0.5 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3 text-emerald-400" /> Managed by Haven
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeading
            label="Platform Features"
            title="Everything you need, nothing you don't"
            sub="Built for both tenants and property owners — one platform that speaks both languages."
          />
          <div className="grid md:grid-cols-3 gap-8">
            {FEATURES.map((f, i) => {
              const ref = useRef(null);
              const inView = useInView(ref, { once: true, margin: "-60px" });
              return (
                <motion.div
                  key={f.title} ref={ref}
                  initial={{ opacity: 0, y: 30 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.6, delay: i * 0.15 }}
                  className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100 hover:shadow-md hover:-translate-y-1 transition-all"
                >
                  <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center text-teal-700 mb-6">
                    {f.icon}
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3">{f.title}</h3>
                  <p className="text-slate-500 leading-relaxed">{f.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── ANIMATED APARTMENT SHOWCASE ── */}
      <section className="py-24 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 flex flex-col lg:flex-row items-center gap-16">
          {/* Stacked 3D cards */}
          <div className="relative w-full lg:w-1/2 h-96 flex items-center justify-center flex-shrink-0">
            {[
              { src: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=80", z: 0, x: 0, y: 0, rotate: 0 },
              { src: "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=600&q=80", z: 1, x: -30, y: 20, rotate: -6 },
              { src: "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=600&q=80", z: 2, x: 30, y: -20, rotate: 8 },
            ].map((card, i) => {
              const ref = useRef(null);
              const inView = useInView(ref, { once: true });
              return (
                <motion.div
                  key={i} ref={ref}
                  initial={{ opacity: 0, x: card.x * 3, y: 60 }}
                  animate={inView ? { opacity: 1, x: card.x, y: card.y } : {}}
                  transition={{ duration: 0.8, delay: i * 0.15, ease: [0.22, 1, 0.36, 1] }}
                  style={{ rotate: card.rotate, zIndex: card.z }}
                  className="absolute w-64 h-80 rounded-2xl overflow-hidden shadow-2xl border-4 border-white"
                >
                  <img src={card.src} alt="" className="w-full h-full object-cover" />
                </motion.div>
              );
            })}
          </div>

          {/* Text */}
          <div className="lg:w-1/2">
            {(() => {
              const ref = useRef(null);
              const inView = useInView(ref, { once: true, margin: "-60px" });
              return (
                <div ref={ref}>
                  <motion.p
                    initial={{ opacity: 0, y: 10 }} animate={inView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.5 }}
                    className="text-sm font-semibold text-teal-600 uppercase tracking-widest mb-4"
                  >For Tenants</motion.p>
                  <motion.h2
                    initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.6, delay: 0.1 }}
                    className="text-4xl font-bold text-slate-900 mb-6 leading-tight"
                  >Live in a building that actually works for you.</motion.h2>
                  <motion.p
                    initial={{ opacity: 0, y: 16 }} animate={inView ? { opacity: 1, y: 0 } : {}}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="text-slate-500 leading-relaxed mb-8"
                  >
                    Stop calling the office. Submit a maintenance request, book the pool, and check announcements — all from the Haven app. Your building, on your terms.
                  </motion.p>
                  {["No more waiting on hold", "Real-time booking availability", "Instant maintenance updates", "One app for everything"].map((item, i) => {
                    return (
                      <motion.div
                        key={item}
                        initial={{ opacity: 0, x: -16 }}
                        animate={inView ? { opacity: 1, x: 0 } : {}}
                        transition={{ duration: 0.5, delay: 0.3 + i * 0.1 }}
                        className="flex items-center gap-3 mb-3"
                      >
                        <CheckCircle2 className="h-5 w-5 text-teal-600 flex-shrink-0" />
                        <span className="text-slate-700 font-medium">{item}</span>
                      </motion.div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section id="testimonials" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-6">
          <SectionHeading
            label="Testimonials"
            title="Trusted by tenants and owners alike"
            sub="Don't take our word for it — hear from the people who use Haven every day."
          />
          <div className="grid md:grid-cols-3 gap-8">
            {TESTIMONIALS.map((t, i) => {
              const ref = useRef(null);
              const inView = useInView(ref, { once: true, margin: "-60px" });
              return (
                <motion.div
                  key={t.name} ref={ref}
                  initial={{ opacity: 0, y: 30 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.6, delay: i * 0.15 }}
                  className="bg-white rounded-2xl p-8 shadow-sm border border-slate-100"
                >
                  <div className="flex items-center gap-1 mb-4">
                    {[1,2,3,4,5].map(s => <Star key={s} className="h-4 w-4 fill-amber-400 text-amber-400" />)}
                  </div>
                  <p className="text-slate-600 leading-relaxed mb-6 italic">"{t.text}"</p>
                  <div className="flex items-center gap-3">
                    <img src={t.avatar} alt={t.name} className="w-10 h-10 rounded-full object-cover" />
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">{t.name}</p>
                      <p className="text-xs text-slate-400">{t.role}</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-28 bg-teal-700 relative overflow-hidden">
        {/* Background blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-teal-600/40 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-teal-800/40 blur-3xl" />
        </div>
        <div className="max-w-3xl mx-auto px-6 text-center relative">
          {(() => {
            const ref = useRef(null);
            const inView = useInView(ref, { once: true });
            return (
              <div ref={ref}>
                <motion.h2
                  initial={{ opacity: 0, y: 24 }} animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.7 }}
                  className="text-4xl md:text-5xl font-bold text-white mb-6 leading-tight"
                >Ready to simplify your property management?</motion.h2>
                <motion.p
                  initial={{ opacity: 0, y: 16 }} animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.7, delay: 0.1 }}
                  className="text-teal-100 text-lg mb-10"
                >Join thousands of tenants and owners already using Haven.</motion.p>
                <motion.div
                  initial={{ opacity: 0, y: 12 }} animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="flex flex-col sm:flex-row gap-4 justify-center"
                >
                  <Link href="/register">
                    <button className="group flex items-center justify-center gap-2 bg-white text-teal-800 px-8 py-3.5 rounded-xl font-semibold hover:bg-teal-50 transition-colors shadow-lg">
                      Get started free
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </Link>
                  <Link href="/login">
                    <button className="flex items-center justify-center gap-2 border-2 border-white/30 text-white px-8 py-3.5 rounded-xl font-semibold hover:bg-white/10 transition-colors">
                      Sign in
                    </button>
                  </Link>
                </motion.div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="py-10 bg-slate-900">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-teal-700 rounded-lg flex items-center justify-center">
              <Building2 className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-white font-bold tracking-tight">Haven</span>
          </div>
          <p className="text-slate-500 text-sm">© 2026 Haven. Modern property management for everyone.</p>
          <div className="flex gap-6">
            <Link href="/login"><span className="text-slate-400 text-sm hover:text-white transition-colors">Sign in</span></Link>
            <Link href="/register"><span className="text-slate-400 text-sm hover:text-white transition-colors">Register</span></Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
