import Link from 'next/link' 

export default function Home() {
  return(
    <main>
    <h1>Home Page</h1>
    <p>it first web</p>


    <Link href="/about">
    ไปที่หน้า about
    </Link>

    <p>ขั้นๆ</p>

    <Link href="/login">
    ไปที่หน้า login
    </Link>

    <p>ขั้นๆ</p>
    
    <Link href="/register">
    ไปที่หน้า register
    </Link>

    </main>
  )
}
