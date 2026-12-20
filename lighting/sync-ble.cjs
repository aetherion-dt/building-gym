const fs=require('node:fs'),path=require('node:path')
const [occupancy,rooms,option]=process.argv.slice(2)
if(!occupancy||!rooms||(option&&option!=='--check'))throw Error('Expected occupancy and room checkout paths, optionally --check')
const dirs=[path.resolve(occupancy,'campus'),path.resolve(rooms,'campus/twin')]
if(!fs.existsSync(path.join(dirs[0],'scale.js'))||!fs.existsSync(path.join(dirs[1],'model.js')))throw Error('Unexpected checkout layout')
for(const d of dirs)for(const name of ['ble.js','ble-test.js']){
 const from=path.join(__dirname,name),to=path.join(d,name)
 if(option==='--check'){
  if(!fs.readFileSync(from).equals(fs.readFileSync(to)))throw Error('Different receiver module: '+to)
 }else fs.copyFileSync(from,to)
}
