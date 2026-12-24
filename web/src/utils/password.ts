// nist 800-63B compliant password requirements
export const PASSWORD_REQUIREMENTS = {
  minLength: 8, // NIST recommends minimum 8
  maxLength: 128, // Prevent DoS attacks
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: false, // nist recommends NOT requiring special chars
  preventCommonPasswords: true,
  preventSequentialChars: true, // prevent "12345", "abcde"
  preventRepeatingChars: true, // prevent "aaaa", "1111"
}

// common weak passwords to check against
const COMMON_PASSWORDS = [
  'password',
  'Password',
  'Password1',
  'Password123',
  '12345678',
  '123456789',
  'qwerty',
  'Qwerty123',
  'letmein',
  'welcome',
  'Welcome1',
  'admin',
  'Admin123',
  'password1',
  'p@ssw0rd',
  'P@ssw0rd',
]

export const validatePassword = (password: string): { isValid: boolean; errors: string[]; warnings: string[] } => {
  const errors: string[] = []
  const warnings: string[] = []

  // length checks
  if (password.length < PASSWORD_REQUIREMENTS.minLength) {
    errors.push(`Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters`)
  }

  if (password.length > PASSWORD_REQUIREMENTS.maxLength) {
    errors.push(`Password must be no more than ${PASSWORD_REQUIREMENTS.maxLength} characters`)
  }

  // character requirements
  if (PASSWORD_REQUIREMENTS.requireUppercase && !/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter')
  }

  if (PASSWORD_REQUIREMENTS.requireLowercase && !/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter')
  }

  if (PASSWORD_REQUIREMENTS.requireNumber && !/\d/.test(password)) {
    errors.push('Password must contain at least one number')
  }

  if (PASSWORD_REQUIREMENTS.requireSpecial && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('Password must contain at least one special character')
  }

  // security checks
  if (PASSWORD_REQUIREMENTS.preventCommonPasswords) {
    const lowerPassword = password.toLowerCase()
    if (COMMON_PASSWORDS.some((common) => lowerPassword === common.toLowerCase())) {
      errors.push('This password is too common. Please choose a more unique password')
    }
  }

  if (PASSWORD_REQUIREMENTS.preventSequentialChars) {
    // check for sequential characters like "abc", "123"
    const hasSequential =
      /(?:abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|012|123|234|345|456|567|678|789)/i.test(
        password,
      )
    if (hasSequential) {
      warnings.push('Avoid sequential characters for a stronger password')
    }
  }

  if (PASSWORD_REQUIREMENTS.preventRepeatingChars) {
    // check for repeating characters like "aaa", "111"
    const hasRepeating = /(.)\1{2,}/.test(password)
    if (hasRepeating) {
      warnings.push('Avoid repeating characters for a stronger password')
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  }
}

// which of the shown rules a password meets so far
export const checkPassword = (password: string) => ({
  minLength: password.length >= PASSWORD_REQUIREMENTS.minLength,
  hasUppercase: /[A-Z]/.test(password),
  hasLowercase: /[a-z]/.test(password),
  hasNumber: /\d/.test(password),
})
