const toolShare=require('../../utils/tool-share')
Page(Object.assign({data:{result:''},onLoad(){this.generate()},generate(){this.setData({result:'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0,v=c==='x'?r:(r&3|8);return v.toString(16)})})},copy(){wx.setClipboardData({data:this.data.result})}},toolShare('UUID生成','/pkg-dev/uuid/uuid')))
