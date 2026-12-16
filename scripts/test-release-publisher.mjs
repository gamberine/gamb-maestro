import {test} from 'node:test';
import assert from 'node:assert/strict';
import {uploadRelease} from './publish-release.mjs';

test('GitHub release resumes partial drafts and verifies digests before publication',async () => {
  const assets = ['skills.zip','channel-stable.json'].map(name => ({name,digest:'sha256:' + name}));
  const release = {id:42,draft:true,assets:[assets[0]]};
  let uploads = 0;
  const host = {
    getOrCreateDraft:() => release,
    upload:(_tag,name) => { uploads++; release.assets.push(assets.find(asset => asset.name === name)); },
    byId:() => release,
    publish:() => {release.draft = false;},
  };
  const plan = {tag:'v1.2.0',assets};
  await uploadRelease(plan,host);
  assert.equal(release.draft,false);
  await uploadRelease(plan,host);
  assert.equal(uploads,1);
  release.assets[0] = {...assets[0],digest:'other'};
  await assert.rejects(uploadRelease(plan,host),/divergente/);
});
