// -Library and tool imports
import chai, { expect } from 'chai'
import chaiHttp from 'chai-http'
import express, { Express } from 'express'

// -Node.js imports
import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

// -Middleware's import
import { webApp } from '@presentation/middlewares/web/webApp'

chai.use(chaiHttp)

describe('webApp', () => {
  const PAGE: string = '<title>Personal Finances</title>'
  let root: string
  let app: Express

  before(() => {
    root = mkdtempSync(join(tmpdir(), 'web-'))
    writeFileSync(join(root, 'index.html'), PAGE)
    writeFileSync(join(root, 'main-ABCD1234.js'), 'run()')
    writeFileSync(join(root, 'ngsw.json'), '{}')
    app = express().use(webApp(root))
  })

  after(() => rmSync(root, { recursive: true, force: true }))

  it('should open the application at any screen', async () => {
    for (const path of ['/', '/dashboard/home', '/auth/verifyEmail?token=a.b']) {
      const res = await chai.request(app).get(path)

      expect(res.text, path).to.equal(PAGE)
      expect(res, path).to.have.header('cache-control', 'no-cache')
      expect(res, path).to.have.header('x-frame-options', 'DENY')
    }
  })

  it('should let the browser keep only the files whose name changes', async () => {
    expect(await chai.request(app).get('/main-ABCD1234.js')).to.have.header('cache-control', /immutable/)
    expect(await chai.request(app).get('/ngsw.json')).to.have.header('cache-control', 'no-cache')
  })

  it('should not answer a page for a missing file or endpoint', async () => {
    for (const path of ['/main-OLD12345.js', '/_api/v/unknown']) {
      expect(await chai.request(app).get(path), path).to.have.status(404)
    }
  })
})
