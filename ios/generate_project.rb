require 'xcodeproj'
require 'fileutils'

root = File.expand_path(__dir__)
project = Xcodeproj::Project.new(File.join(root, 'Shenxing.xcodeproj'))
target = project.new_target(:application, 'Shenxing', :ios, '15.0')
group = project.main_group.new_group('Shenxing', 'Shenxing')
%w[AppDelegate.swift WebViewController.swift].each do |name|
  target.source_build_phase.add_file_reference(group.new_file(name))
end
target.resources_build_phase.add_file_reference(group.new_file('Bridge.js'))
assets = project.main_group.new_file('../assets')
assets.last_known_file_type = 'folder'
target.resources_build_phase.add_file_reference(assets)
icons = group.new_file('Assets.xcassets')
target.resources_build_phase.add_file_reference(icons)
target.build_configurations.each do |config|
  config.build_settings.merge!({
    'PRODUCT_BUNDLE_IDENTIFIER' => 'cn.shenxing.app',
    'PRODUCT_NAME' => 'Shenxing',
    'SWIFT_VERSION' => '5.0',
    'IPHONEOS_DEPLOYMENT_TARGET' => '15.0',
    'TARGETED_DEVICE_FAMILY' => '1,2',
    'INFOPLIST_FILE' => 'Shenxing/Info.plist',
    'CURRENT_PROJECT_VERSION' => ENV.fetch('BUILD_NUMBER', '41'),
    'MARKETING_VERSION' => '1.3.28',
    'DEVELOPMENT_TEAM' => 'A5SMN35LH4',
    'CODE_SIGN_STYLE' => 'Manual',
    'ASSETCATALOG_COMPILER_APPICON_NAME' => 'AppIcon',
    'GENERATE_INFOPLIST_FILE' => 'NO'
  })
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target)
scheme.set_launch_target(target)
scheme.save_as(project.path, 'Shenxing', true)
puts 'Generated Shenxing.xcodeproj'
