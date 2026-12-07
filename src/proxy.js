import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'

export async function proxy(request) {
  // 1. Initialize Response
  let response = NextResponse.next({
    request: { headers: request.headers },
  })

  // 2. Setup Supabase
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // 3. Get User
  const { data: { user } } = await supabase.auth.getUser()
  const path = request.nextUrl.pathname
  console.log(`  Middleware running for: ${path} | User: ${user ? user.email : 'Guest'}`)

  // --- SECURITY GATES ---
  
  // GATE 1: ADMIN PROTECTION
  // Matches "/admin" AND "/admin/anything"
  if (path.startsWith('/admin')) {
    // Allow access to the Login Page itself
    if (path === '/admin/login') {
      // If already logged in as Admin, skip login and go to Dashboard
      if (user?.app_metadata?.role === 'admin') {
        return NextResponse.redirect(new URL('/admin', request.url))
      }
      return response // Let them see the login page
    }
    
    // If NOT logged in -> Kick to Admin Login
    if (!user) {
      console.log("  Blocked: Guest trying to access Admin")
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
    
    // If logged in but NOT Admin -> send back to the admin login with an
    // explanation instead of silently dumping them on the student dashboard.
    if (user.app_metadata?.role !== 'admin') {
      console.log("  Blocked: Student trying to access Admin")
      return NextResponse.redirect(new URL('/admin/login?reason=not-admin', request.url))
    }
  }

  // GATE 2: STUDENT PROTECTION
  const studentRoutes = ['/dashboard', '/scanner', '/profile']
  
  // Check if current path starts with any of the student routes
  if (studentRoutes.some(route => path.startsWith(route))) {
    if (!user) {
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }

  // GATE 3: AUTH PAGE REDIRECT
  // If logged in, don't let them see Login/Signup pages
  if (user && (path === '/login' || path === '/signup')) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return response
}

// THE UNIVERSAL MATCHER
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|manifest\\.json|sw\\.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}