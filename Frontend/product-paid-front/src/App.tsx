import styles from './App.module.css'

function App() {
  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <p className={styles.brand}>Product Store</p>
      </header>
      <main className={styles.main}>
        <h1>Products</h1>
      </main>
    </div>
  )
}

export default App
