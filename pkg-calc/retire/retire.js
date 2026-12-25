Page({
  data: {
    showResult: false,
    birthDate: '',
    workDate: '',
    genderIndex: 0,
    genderOptions: ['请选择', '男', '女 (管理/技术) - 55岁', '女 (普通工人) - 50岁'],
    errorMsg: '',
    // 结果数据
    daysRemaining: 0,
    progressPercent: 0,
    startWorkAge: 0,
    maxFinalAge: 0,
    finalAge: 0,
    retirementDate: '',
    delayMonths: 0,
    genderText: '',
    birthDisplay: '',
    workDisplay: ''
  },

  onBirthChange(e) {
    this.setData({ birthDate: e.detail.value })
  },

  onWorkChange(e) {
    this.setData({ workDate: e.detail.value })
  },

  onGenderChange(e) {
    this.setData({ genderIndex: e.detail.value })
  },

  calculateRetirement() {
    const { birthDate, workDate, genderIndex } = this.data
    
    if (!birthDate) {
      this.setData({ errorMsg: '请选择出生年月' })
      return
    }
    if (genderIndex === 0) {
      this.setData({ errorMsg: '请选择性别与身份' })
      return
    }
    if (!workDate) {
      this.setData({ errorMsg: '请选择第一次工作年月' })
      return
    }
    
    this.setData({ errorMsg: '' })
    
    // 获取性别参数
    let gender = ''
    let originalAge = 0
    let maxDelayMonths = 0
    let delayStep = 0
    let maxFinalAge = 0
    
    if (genderIndex === 1) { // 男
      gender = 'male'
      originalAge = 60
      maxDelayMonths = 36
      delayStep = 4
      maxFinalAge = 63
    } else if (genderIndex === 2) { // 女 55岁档
      gender = 'female_55'
      originalAge = 55
      maxDelayMonths = 36
      delayStep = 4
      maxFinalAge = 58
    } else { // 女 50岁档
      gender = 'female_50'
      originalAge = 50
      maxDelayMonths = 60
      delayStep = 2
      maxFinalAge = 55
    }
    
    const birth = new Date(birthDate + '-01')
    const work = new Date(workDate + '-01')
    const today = new Date()
    
    if (work < birth) {
      this.setData({ errorMsg: '工作年月不能早于出生年月' })
      return
    }
    
    // 原定退休日期
    const originalRetire = new Date(birth)
    originalRetire.setFullYear(birth.getFullYear() + originalAge)
    
    // 政策开始日期
    const policyStart = new Date('2025-01-01')
    let finalRetire = new Date(originalRetire)
    let delayMonths = 0
    
    if (originalRetire >= policyStart) {
      const yearsDiff = originalRetire.getFullYear() - policyStart.getFullYear()
      const monthsDiff = originalRetire.getMonth() - policyStart.getMonth()
      const totalMonthsAffected = yearsDiff * 12 + monthsDiff
      
      if (totalMonthsAffected >= 0) {
        delayMonths = Math.floor(totalMonthsAffected / delayStep) + 1
      }
      delayMonths = Math.min(delayMonths, maxDelayMonths)
      finalRetire.setMonth(originalRetire.getMonth() + delayMonths)
    }
    
    // 剩余天数
    const timeDiff = finalRetire.getTime() - today.getTime()
    const daysRemaining = Math.max(0, Math.ceil(timeDiff / (1000 * 60 * 60 * 24)))
    
    // 进度百分比
    const totalWorkDays = (finalRetire.getTime() - work.getTime()) / (1000 * 60 * 60 * 24)
    const elapsedWorkDays = (today.getTime() - work.getTime()) / (1000 * 60 * 60 * 24)
    let progressPercent = 0
    if (totalWorkDays > 0) {
      progressPercent = Math.min(100, (elapsedWorkDays / totalWorkDays) * 100)
    }
    
    // 开始工作年龄
    const startWorkAgeYears = this.getYearDifference(birth, work)
    
    // 最终退休年龄
    const finalAge = originalAge + Math.floor(delayMonths / 12)
    
    // 格式化显示
    const birthYear = birth.getFullYear()
    const birthMonth = birth.getMonth() + 1
    const workYear = work.getFullYear()
    const workMonth = work.getMonth() + 1
    const retireYear = finalRetire.getFullYear()
    const retireMonth = finalRetire.getMonth() + 1
    
    let genderText = ''
    if (genderIndex === 1) genderText = '男'
    else if (genderIndex === 2) genderText = '女 (55岁档)'
    else genderText = '女 (50岁档)'
    
    this.setData({
      showResult: true,
      daysRemaining: daysRemaining,
      progressPercent: progressPercent.toFixed(1),
      startWorkAge: Math.floor(startWorkAgeYears),
      maxFinalAge: maxFinalAge,
      finalAge: finalAge,
      retirementDate: `${retireYear}年${retireMonth}月`,
      delayMonths: delayMonths,
      genderText: genderText,
      birthDisplay: `${birthYear}年${birthMonth}月`,
      workDisplay: `${workYear}年${workMonth}月`
    })
  },
  
  getYearDifference(date1, date2) {
    const diffTime = Math.abs(date2.getTime() - date1.getTime())
    const msPerYear = 365.25 * 24 * 60 * 60 * 1000
    return diffTime / msPerYear
  },
  
  backToInput() {
    this.setData({ showResult: false })
  },
    // ✨ 分享功能
    onShareAppMessage() {
      return {
        title: '退休年龄计算器｜算算你还有多久退休',
        path: '/pkg-calc/retire/retire'
      }
    },
    onShareTimeline() {
      return {
        title: '退休年龄计算器｜算算你还有多久退休',
        query: 'from=timeline'
      }
    }
})