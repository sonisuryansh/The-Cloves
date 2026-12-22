import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { connectDatabase, disconnectDatabase } from '../src/config/db.js'
import { DEFAULT_ADMIN_PERMISSIONS, DEFAULT_USER_PERMISSIONS } from '../src/constants/roles.js'
import { AuditLogModel } from '../src/models/AuditLog.js'
import { OrganisationModel } from '../src/models/Organisation.js'
import { ProjectModel } from '../src/models/Project.js'
import { ProjectMemberModel } from '../src/models/ProjectMember.js'
import { RefreshTokenModel } from '../src/models/RefreshToken.js'
import { UserModel } from '../src/models/User.js'
import { hashPassword } from '../src/utils/password.js'
import { signProjectToken } from '../src/utils/tokens.js'

const app = createApp()
let mongoServer: MongoMemoryServer

interface TestFixtures {
  orgAId: string
  orgBId: string
  adminA: { id: string; token: string; refreshToken: string }
  adminB: { id: string; token: string }
  user1: { id: string; token: string }
  user2: { id: string; token: string }
  projectA1Id: string
  projectA2Id: string
}

async function login(email: string, password: string) {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password })
  expect(res.status).toBe(200)
  return {
    accessToken: res.body.accessToken as string,
    refreshToken: res.body.refreshToken as string,
    user: res.body.user as { id: string; systemRole: string }
  }
}

async function setupFixtures(): Promise<TestFixtures> {
  const orgA = await OrganisationModel.create({ name: 'Org Alpha', code: 'ALPHA' })
  const orgB = await OrganisationModel.create({ name: 'Org Beta', code: 'BETA' })

  const pwHash = await hashPassword('Password123!')
  const projectPwHash = await hashPassword('ProjectSecret#1')

  const adminADoc = await UserModel.create({
    organisationId: orgA._id,
    name: 'Admin A',
    email: 'admin.a@test.local',
    passwordHash: pwHash,
    systemRole: 'ADMIN',
    displayRole: 'Admin',
    department: 'Ops',
    permissions: DEFAULT_ADMIN_PERMISSIONS,
    status: 'active'
  })

  const adminBDoc = await UserModel.create({
    organisationId: orgB._id,
    name: 'Admin B',
    email: 'admin.b@test.local',
    passwordHash: pwHash,
    systemRole: 'ADMIN',
    displayRole: 'Admin',
    department: 'Ops',
    permissions: DEFAULT_ADMIN_PERMISSIONS,
    status: 'active'
  })

  const user1Doc = await UserModel.create({
    organisationId: orgA._id,
    name: 'User One',
    email: 'user1@test.local',
    passwordHash: pwHash,
    systemRole: 'USER',
    displayRole: 'Engineer',
    department: 'Engineering',
    permissions: DEFAULT_USER_PERMISSIONS,
    status: 'active'
  })

  const user2Doc = await UserModel.create({
    organisationId: orgA._id,
    name: 'User Two',
    email: 'user2@test.local',
    passwordHash: pwHash,
    systemRole: 'USER',
    displayRole: 'Engineer',
    department: 'Engineering',
    permissions: DEFAULT_USER_PERMISSIONS,
    status: 'active'
  })

  const proj1 = await ProjectModel.create({
    organisationId: orgA._id,
    key: 'PRJ1',
    name: 'Code Project One',
    type: 'CODE',
    category: 'Software',
    status: 'active',
    ownerId: adminADoc._id,
    startDate: '2026-12-01',
    deadline: '2026-12-30',
    passwordHash: projectPwHash,
    passwordVersion: 1
  })

  const proj2 = await ProjectModel.create({
    organisationId: orgA._id,
    key: 'PRJ2',
    name: 'Office Project Two',
    type: 'OFFICE',
    category: 'Research',
    status: 'active',
    ownerId: adminADoc._id,
    startDate: '2026-12-01',
    deadline: '2026-12-30',
    passwordHash: projectPwHash,
    passwordVersion: 1
  })

  // Assign user1 to proj1 & proj2; assign user2 to proj1 only
  await ProjectMemberModel.insertMany([
    { organisationId: orgA._id, projectId: proj1._id, userId: adminADoc._id, addedBy: adminADoc._id, isActive: true },
    { organisationId: orgA._id, projectId: proj1._id, userId: user1Doc._id, addedBy: adminADoc._id, isActive: true },
    { organisationId: orgA._id, projectId: proj1._id, userId: user2Doc._id, addedBy: adminADoc._id, isActive: true },
    { organisationId: orgA._id, projectId: proj2._id, userId: user1Doc._id, addedBy: adminADoc._id, isActive: true }
  ])

  const adminALogin = await login('admin.a@test.local', 'Password123!')
  const adminBLogin = await login('admin.b@test.local', 'Password123!')
  const user1Login = await login('user1@test.local', 'Password123!')
  const user2Login = await login('user2@test.local', 'Password123!')

  return {
    orgAId: orgA._id.toString(),
    orgBId: orgB._id.toString(),
    adminA: { id: adminADoc._id.toString(), token: adminALogin.accessToken, refreshToken: adminALogin.refreshToken },
    adminB: { id: adminBDoc._id.toString(), token: adminBLogin.accessToken },
    user1: { id: user1Doc._id.toString(), token: user1Login.accessToken },
    user2: { id: user2Doc._id.toString(), token: user2Login.accessToken },
    projectA1Id: proj1._id.toString(),
    projectA2Id: proj2._id.toString()
  }
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create()
  await connectDatabase(mongoServer.getUri())
})

afterAll(async () => {
  await disconnectDatabase()
  await mongoServer.stop()
})

beforeEach(async () => {
  const collections = mongoose.connection.collections
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({})
  }
})

describe('Phase 1: Authentication & Rotating Refresh Tokens', () => {
  it('logs in with valid credentials and returns access + refresh tokens and /me', async () => {
    const f = await setupFixtures()

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${f.adminA.token}`)

    expect(meRes.status).toBe(200)
    expect(meRes.body.user.systemRole).toBe('ADMIN')
    expect(meRes.body.organisation.code).toBe('ALPHA')
  })

  it('rejects wrong login password with uniform error envelope', async () => {
    await setupFixtures()

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'user1@test.local', password: 'WrongPassword!' })

    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS')
    expect(res.body.error.requestId).toBeDefined()
  })

  it('rotates refresh tokens and revokes entire family on reuse', async () => {
    const f = await setupFixtures()

    const rot1 = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: f.adminA.refreshToken })
    expect(rot1.status).toBe(200)
    expect(rot1.body.refreshToken).not.toBe(f.adminA.refreshToken)

    // Reusing the old token triggers family revocation
    const reuse = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: f.adminA.refreshToken })
    expect(reuse.status).toBe(401)
    expect(reuse.body.error.code).toBe('REFRESH_TOKEN_REUSED')

    // Even the newer rotated token from the same family is now revoked
    const afterReuse = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rot1.body.refreshToken })
    expect(afterReuse.status).toBe(401)
    expect(afterReuse.body.error.code).toBe('REFRESH_TOKEN_REUSED')
  })

  it('revokes refresh token on logout', async () => {
    const f = await setupFixtures()

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .send({ refreshToken: f.adminA.refreshToken })
    expect(logoutRes.status).toBe(200)

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: f.adminA.refreshToken })
    expect(refreshRes.status).toBe(401)
    expect(await RefreshTokenModel.countDocuments({ revokedAt: { $exists: true } })).toBeGreaterThan(0)
  })
})

describe('Phase 1: Project Isolation, Password Lock & Token Binding', () => {
  it('blocks access to another user project and prevents cross-org admin access', async () => {
    const f = await setupFixtures()

    // user2 is NOT a member of projectA2
    const listRes = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${f.user2.token}`)
    expect(listRes.status).toBe(200)
    expect(listRes.body.projects.map((p: { id: string }) => p.id)).toEqual([f.projectA1Id])

    const unlockRes = await request(app)
      .post(`/api/v1/projects/${f.projectA2Id}/unlock`)
      .set('Authorization', `Bearer ${f.user2.token}`)
      .send({ password: 'ProjectSecret#1' })
    expect(unlockRes.status).toBe(403)
    expect(unlockRes.body.error.code).toBe('NOT_PROJECT_MEMBER')

    // Admin from Org B cannot see or unlock Org A's project
    const crossOrgGet = await request(app)
      .get(`/api/v1/projects/${f.projectA1Id}`)
      .set('Authorization', `Bearer ${f.adminB.token}`)
    expect(crossOrgGet.status).toBe(404)

    const crossOrgUnlock = await request(app)
      .post(`/api/v1/projects/${f.projectA1Id}/unlock`)
      .set('Authorization', `Bearer ${f.adminB.token}`)
      .send({ password: 'ProjectSecret#1' })
    expect(crossOrgUnlock.status).toBe(404)
  })

  it('requires X-Project-Token for USER to read project details and blocks lock bypass attempts', async () => {
    const f = await setupFixtures()

    // Missing project token
    const noTokenRes = await request(app)
      .get(`/api/v1/projects/${f.projectA1Id}`)
      .set('Authorization', `Bearer ${f.user1.token}`)
    expect(noTokenRes.status).toBe(403)
    expect(noTokenRes.body.error.code).toBe('PROJECT_TOKEN_REQUIRED')

    // Using access token as X-Project-Token must fail
    const accessAsProjectRes = await request(app)
      .get(`/api/v1/projects/${f.projectA1Id}`)
      .set('Authorization', `Bearer ${f.user1.token}`)
      .set('X-Project-Token', f.user1.token)
    expect(accessAsProjectRes.status).toBe(403)
    expect(accessAsProjectRes.body.error.code).toBe('INVALID_PROJECT_TOKEN')

    // Unlock projectA1 for user1
    const unlock1 = await request(app)
      .post(`/api/v1/projects/${f.projectA1Id}/unlock`)
      .set('Authorization', `Bearer ${f.user1.token}`)
      .send({ password: 'ProjectSecret#1' })
    expect(unlock1.status).toBe(200)
    const tokenForUser1Proj1 = unlock1.body.projectToken as string

    // Succeeds on matching user & project
    const okRes = await request(app)
      .get(`/api/v1/projects/${f.projectA1Id}`)
      .set('Authorization', `Bearer ${f.user1.token}`)
      .set('X-Project-Token', tokenForUser1Proj1)
    expect(okRes.status).toBe(200)
    expect(okRes.body.project.id).toBe(f.projectA1Id)
    expect(okRes.body.project.passwordHash).toBeUndefined()

    // Using user1's projectA1 token on projectA2 must fail
    const wrongProjectRes = await request(app)
      .get(`/api/v1/projects/${f.projectA2Id}`)
      .set('Authorization', `Bearer ${f.user1.token}`)
      .set('X-Project-Token', tokenForUser1Proj1)
    expect(wrongProjectRes.status).toBe(403)
    expect(wrongProjectRes.body.error.code).toBe('PROJECT_TOKEN_MISMATCH')

    // Using user1's projectA1 token as user2 must fail
    const wrongUserRes = await request(app)
      .get(`/api/v1/projects/${f.projectA1Id}`)
      .set('Authorization', `Bearer ${f.user2.token}`)
      .set('X-Project-Token', tokenForUser1Proj1)
    expect(wrongUserRes.status).toBe(403)
    expect(wrongUserRes.body.error.code).toBe('PROJECT_TOKEN_MISMATCH')

    // Using project token as Bearer auth token must fail
    const projectAsAuthRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${tokenForUser1Proj1}`)
    expect(projectAsAuthRes.status).toBe(401)
  })

  it('locks project access for 15 minutes after 5 wrong passwords and logs every attempt', async () => {
    const f = await setupFixtures()

    for (let i = 1; i <= 4; i++) {
      const res = await request(app)
        .post(`/api/v1/projects/${f.projectA1Id}/unlock`)
        .set('Authorization', `Bearer ${f.user1.token}`)
        .send({ password: `bad-password-${i}` })
      expect(res.status).toBe(401)
      expect(res.body.error.code).toBe('INVALID_PROJECT_PASSWORD')
      expect(res.body.error.details.remainingAttempts).toBe(5 - i)
    }

    // 5th wrong attempt triggers 15-minute lockout
    const fifth = await request(app)
      .post(`/api/v1/projects/${f.projectA1Id}/unlock`)
      .set('Authorization', `Bearer ${f.user1.token}`)
      .send({ password: 'bad-password-5' })
    expect(fifth.status).toBe(423)
    expect(fifth.body.error.code).toBe('PROJECT_LOCKED')

    // Even the correct password is blocked while locked
    const whileLocked = await request(app)
      .post(`/api/v1/projects/${f.projectA1Id}/unlock`)
      .set('Authorization', `Bearer ${f.user1.token}`)
      .send({ password: 'ProjectSecret#1' })
    expect(whileLocked.status).toBe(423)
    expect(whileLocked.body.error.code).toBe('PROJECT_LOCKED')

    // Another member (user2) is NOT locked out
    const user2Unlock = await request(app)
      .post(`/api/v1/projects/${f.projectA1Id}/unlock`)
      .set('Authorization', `Bearer ${f.user2.token}`)
      .send({ password: 'ProjectSecret#1' })
    expect(user2Unlock.status).toBe(200)

    // Verify all 6 attempts by user1 were logged in AuditLog
    const user1Attempts = await AuditLogModel.find({
      projectId: f.projectA1Id,
      actorId: f.user1.id,
      action: 'project.unlock'
    }).lean()
    expect(user1Attempts).toHaveLength(6)
    expect(user1Attempts.filter((a) => a.outcome === 'failure')).toHaveLength(4)
    expect(user1Attempts.filter((a) => a.outcome === 'blocked')).toHaveLength(2)
  })

  it('rejects expired project token with 401 PROJECT_TOKEN_EXPIRED', async () => {
    const f = await setupFixtures()

    const { token: expiredToken } = signProjectToken({
      userId: f.user1.id,
      organisationId: f.orgAId,
      projectId: f.projectA1Id,
      passwordVersion: 1,
      expiresIn: '-5s'
    })

    const res = await request(app)
      .get(`/api/v1/projects/${f.projectA1Id}`)
      .set('Authorization', `Bearer ${f.user1.token}`)
      .set('X-Project-Token', expiredToken)

    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('PROJECT_TOKEN_EXPIRED')
  })

  it('immediately revokes project tokens on admin password reset', async () => {
    const f = await setupFixtures()

    const unlock = await request(app)
      .post(`/api/v1/projects/${f.projectA1Id}/unlock`)
      .set('Authorization', `Bearer ${f.user1.token}`)
      .send({ password: 'ProjectSecret#1' })
    const oldProjectToken = unlock.body.projectToken as string

    // Non-admin cannot reset password
    const forbiddenReset = await request(app)
      .post(`/api/v1/projects/${f.projectA1Id}/reset-password`)
      .set('Authorization', `Bearer ${f.user1.token}`)
      .send({ newPassword: 'HackedPassword!' })
    expect(forbiddenReset.status).toBe(403)

    // Admin resets password
    const resetRes = await request(app)
      .post(`/api/v1/projects/${f.projectA1Id}/reset-password`)
      .set('Authorization', `Bearer ${f.adminA.token}`)
      .send({ newPassword: 'NewProjectSecret#2' })
    expect(resetRes.status).toBe(200)
    expect(resetRes.body.passwordVersion).toBe(2)

    // Old project token is revoked immediately
    const afterReset = await request(app)
      .get(`/api/v1/projects/${f.projectA1Id}`)
      .set('Authorization', `Bearer ${f.user1.token}`)
      .set('X-Project-Token', oldProjectToken)
    expect(afterReset.status).toBe(401)
    expect(afterReset.body.error.code).toBe('PROJECT_TOKEN_REVOKED')

    // Unlocking with the new password succeeds
    const reUnlock = await request(app)
      .post(`/api/v1/projects/${f.projectA1Id}/unlock`)
      .set('Authorization', `Bearer ${f.user1.token}`)
      .send({ password: 'NewProjectSecret#2' })
    expect(reUnlock.status).toBe(200)
  })

  it('immediately revokes access when admin removes a member', async () => {
    const f = await setupFixtures()

    const unlock = await request(app)
      .post(`/api/v1/projects/${f.projectA1Id}/unlock`)
      .set('Authorization', `Bearer ${f.user2.token}`)
      .send({ password: 'ProjectSecret#1' })
    const user2Token = unlock.body.projectToken as string

    // Admin removes user2 from projectA1
    const removeRes = await request(app)
      .delete(`/api/v1/projects/${f.projectA1Id}/members/${f.user2.id}`)
      .set('Authorization', `Bearer ${f.adminA.token}`)
    expect(removeRes.status).toBe(200)

    // Existing project token immediately fails
    const accessAfterRemove = await request(app)
      .get(`/api/v1/projects/${f.projectA1Id}`)
      .set('Authorization', `Bearer ${f.user2.token}`)
      .set('X-Project-Token', user2Token)
    expect(accessAfterRemove.status).toBe(403)
    expect(accessAfterRemove.body.error.code).toBe('NOT_PROJECT_MEMBER')

    // Project disappears from user2's list
    const listAfterRemove = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${f.user2.token}`)
    expect(listAfterRemove.body.projects).toHaveLength(0)
  })

  it('prevents USER from creating projects even if sending forged role/org fields', async () => {
    const f = await setupFixtures()

    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${f.user1.token}`)
      .send({
        name: 'Forged Project',
        type: 'CODE',
        startDate: '2026-12-01',
        deadline: '2026-12-30',
        password: 'Password123!',
        systemRole: 'ADMIN',
        organisationId: f.orgBId
      })
    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe('INSUFFICIENT_ROLE')
  })
})
