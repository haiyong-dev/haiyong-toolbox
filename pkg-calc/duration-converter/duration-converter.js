const life=require('../life-tool')
const share=require('../../utils/tool-share')
const id='durationConverter'
const factors=[1,60,3600,86400]
Page(Object.assign({data:{value:'',units:['秒','分钟','小时','天'],unitIndex:0,result:'请输入时长'},onLoad(){const d=life.load(id);if(d)this.setData(d)},setValue(e){this.setData({value:e.detail.value})},setUnit(e){this.setData({unitIndex:Number(e.detail.value)})},calc(){const v=life.num(this.data.value);if(!(v>=0)){life.showInvalid();return}const seconds=v*factors[this.data.unitIndex],result=`${seconds.toFixed(2)} 秒\n${(seconds/60).toFixed(2)} 分钟\n${(seconds/3600).toFixed(2)} 小时\n${(seconds/86400).toFixed(4)} 天`;this.setData({result});life.save(id,{value:this.data.value,unitIndex:this.data.unitIndex,result})},clearRecent(){life.clear(id);this.setData({value:'',unitIndex:0,result:'请输入时长'})}},share('时长换算','/pkg-calc/duration-converter/duration-converter')))
