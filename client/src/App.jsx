import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import * as API from './api.js'
import AlertArea from './components/AlertArea.jsx'
import HeaderNav from './components/HeaderNav.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import { clonePlan, getAddEligibility, getRemoveEligibility } from './utils/planRules.js'

function App() {
  const [user, setUser] = useState(null)
  const [courses, setCourses] = useState([])
  const [studyPlan, setStudyPlan] = useState(null)
  const [draftPlan, setDraftPlan] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [alert, setAlert] = useState(null)

  useEffect(() => {
    let ignore = false

    async function loadInitialData() {
      try {
        const [catalog, currentUser] = await Promise.all([
          API.listCourses(),
          API.getCurrentUser().catch((err) => (err.status === 401 ? null : Promise.reject(err))),
        ])

        if (ignore) return
        setCourses(catalog)
        setUser(currentUser)
      } catch (err) {
        if (!ignore) setAlert({ type: 'error', message: err.message })
      } finally {
        if (!ignore) setIsLoading(false)
      }
    }

    loadInitialData()
    return () => {
      ignore = true
    }
  }, [])

  useEffect(() => {
    let ignore = false

    async function loadStudyPlan() {
      if (!user) {
        setStudyPlan(null)
        setDraftPlan(null)
        return
      }

      try {
        const plan = await API.getStudyPlan()
        if (!ignore) setStudyPlan(plan)
      } catch (err) {
        if (!ignore) setAlert({ type: 'error', message: err.message })
      }
    }

    loadStudyPlan()
    return () => {
      ignore = true
    }
  }, [user])

  async function refreshCatalog() {
    const catalog = await API.listCourses()
    setCourses(catalog)
  }

  async function handleLogin(username, password) {
    const loggedUser = await API.login(username, password)
    setUser(loggedUser)
    setAlert({ type: 'success', message: `Logged in as ${loggedUser.name}.` })
  }

  async function handleLogout() {
    await API.logout()
    setUser(null)
    setStudyPlan(null)
    setDraftPlan(null)
    setAlert({ type: 'info', message: 'Logged out.' })
    await refreshCatalog()
  }

  function handleCreateDraft(planType) {
    setDraftPlan({
      planType,
      minCredits: 0,
      maxCredits: 0,
      totalCredits: 0,
      courses: [],
    })
    setAlert({ type: 'info', message: 'Draft study plan created. Add courses from the catalog.' })
  }

  function handleEditDraft() {
    setDraftPlan(clonePlan(studyPlan))
    setAlert({ type: 'info', message: 'Editing started. Save to persist changes or cancel to discard them.' })
  }

  function handleAddCourse(course) {
    const eligibility = getAddEligibility(course, draftPlan, courses, studyPlan)
    if (!eligibility.canAdd) {
      setAlert({ type: 'error', message: eligibility.reason })
      return
    }

    setDraftPlan((current) => ({
      ...current,
      courses: [...current.courses, course].sort((a, b) => a.name.localeCompare(b.name)),
    }))
    setAlert({ type: 'success', message: `${course.code} added to the draft.` })
  }

  function handleRemoveCourse(courseCode) {
    const eligibility = getRemoveEligibility(courseCode, draftPlan, courses)
    if (!eligibility.canRemove) {
      setAlert({ type: 'error', message: eligibility.reason })
      return
    }

    setDraftPlan((current) => ({
      ...current,
      courses: current.courses.filter((course) => course.code !== courseCode),
    }))
    setAlert({ type: 'info', message: `${courseCode} removed from the draft.` })
  }

  async function handleSaveDraft() {
    try {
      const savedPlan = await API.saveStudyPlan(
        draftPlan.planType,
        draftPlan.courses.map((course) => course.code),
      )
      setStudyPlan(savedPlan)
      setDraftPlan(null)
      await refreshCatalog()
      setAlert({ type: 'success', message: 'Study plan saved.' })
    } catch (err) {
      setAlert({ type: 'error', message: err.message })
      await refreshCatalog().catch(() => {})
    }
  }

  function handleCancelDraft() {
    setDraftPlan(null)
    setAlert({ type: 'info', message: 'Draft changes discarded.' })
  }

  async function handleDeletePlan() {
    if (!window.confirm('Delete the persisted study plan?')) return

    try {
      await API.deleteStudyPlan()
      setStudyPlan(null)
      setDraftPlan(null)
      await refreshCatalog()
      setAlert({ type: 'success', message: 'Study plan deleted.' })
    } catch (err) {
      setAlert({ type: 'error', message: err.message })
    }
  }

  return (
    <>
      <HeaderNav user={user} onLogout={handleLogout} />
      <AlertArea alert={alert} onClear={() => setAlert(null)} />
      {isLoading ? (
        <main className="loading-state">Loading StudyPlan...</main>
      ) : (
        <Routes>
          <Route
            path="/"
            element={(
              <HomePage
                user={user}
                courses={courses}
                studyPlan={studyPlan}
                draftPlan={draftPlan}
                onCreateDraft={handleCreateDraft}
                onEditDraft={handleEditDraft}
                onAddCourse={handleAddCourse}
                onRemoveCourse={handleRemoveCourse}
                onSaveDraft={handleSaveDraft}
                onCancelDraft={handleCancelDraft}
                onDeletePlan={handleDeletePlan}
              />
            )}
          />
          <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </>
  )
}

export default App
