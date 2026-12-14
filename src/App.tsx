import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Footer from './components/Footer'
import Header from './components/Header'
import Browse from './screens/Browse'
import Detail from './screens/Detail'
import Live from './screens/Live'
import MyList from './screens/MyList'
import Search from './screens/Search'
import Settings from './screens/Settings'
import Unreleased from './screens/Unreleased'

export default function App() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-full bg-bg">
      <Header />
      <main className="shell">
        <Routes>
          <Route path="/" element={<Browse type="movie" />} />
          <Route path="/shows" element={<Browse type="tv" />} />
          <Route path="/unreleased" element={<Unreleased />} />
          <Route path="/search" element={<Search />} />
          <Route path="/title/:type/:id" element={<Detail />} />
          <Route path="/live" element={<Live />} />
          <Route path="/list" element={<MyList />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Browse type="movie" />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
