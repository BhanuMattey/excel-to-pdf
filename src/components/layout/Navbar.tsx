import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import SiteHeader from './SiteHeader'

const Navbar = () => {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  return <SiteHeader signedIn={!!user} onSignOut={handleSignOut} sticky />
}

export default Navbar
