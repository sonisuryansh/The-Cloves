import { connectDatabase, disconnectDatabase } from '../config/db.js'
import { env } from '../config/env.js'
import { DEFAULT_ADMIN_PERMISSIONS } from '../constants/roles.js'
import { OrganisationModel } from '../models/Organisation.js'
import { UserModel } from '../models/User.js'
import { hashPassword } from '../utils/password.js'

async function seed() {
  await connectDatabase(env.MONGODB_URI)

  let org = await OrganisationModel.findOne({ code: env.SEED_ORG_CODE.toUpperCase() })
  if (!org) {
    org = await OrganisationModel.create({
      name: env.SEED_ORG_NAME,
      code: env.SEED_ORG_CODE.toUpperCase(),
      plan: 'Enterprise'
    })
    console.log(`Created organisation: ${org.name} (${org.code})`)
  } else {
    console.log(`Organisation already exists: ${org.name} (${org.code})`)
  }

  const adminEmail = env.SEED_ADMIN_EMAIL.toLowerCase()
  const existingAdmin = await UserModel.findOne({ email: adminEmail })
  if (!existingAdmin) {
    const passwordHash = await hashPassword(env.SEED_ADMIN_PASSWORD)
    await UserModel.create({
      organisationId: org._id,
      name: env.SEED_ADMIN_NAME,
      email: adminEmail,
      avatar: '',
      passwordHash,
      systemRole: 'ADMIN',
      displayRole: 'Administrator',
      department: 'Administration',
      permissions: DEFAULT_ADMIN_PERMISSIONS,
      status: 'active'
    })
    console.log(`Created initial ADMIN account: ${adminEmail}`)
  } else {
    console.log(`ADMIN account already exists: ${adminEmail}`)
  }

  await disconnectDatabase()
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
