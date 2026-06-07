import { useNavigate } from 'react-router-dom'
import FoodForm from '../components/FoodForm'

export default function Register() {
  const navigate = useNavigate()

  const handleSave = async () => {
    navigate('/')
  }

  const handleCancel = () => {
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b px-4 py-3 flex items-center gap-3 sticky top-0 z-10">
        <button onClick={handleCancel} className="text-green-600 font-medium">← 戻る</button>
        <h1 className="flex-1 text-base font-semibold">食材を追加</h1>
      </header>

      <FoodForm
        onSave={handleSave}
        onCancel={handleCancel}
        isNew={true}
      />
    </div>
  )
}
